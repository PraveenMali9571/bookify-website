'use client';

import {
  CustomerSafeSlipData,
  registerBookifyPdfFonts,
  renderSingleShipmentPdfBlob,
  resolveBrowserBookifyLogoDataUri,
  resolveBrowserCustomerLogoDataUri,
  toCustomerSafeSlipData,
} from '@bookify/pdf-document';
import {
  buildDeterministicPdfCacheKey,
  isValidPdfBytes,
  pdfCache,
  PdfCacheAdapter,
  PdfCacheBackendKind,
  PdfCacheKeyInput,
} from './pdfCache';
import type {
  ShipmentPdfWorkerRequest,
  ShipmentPdfWorkerResponse,
} from '../workers/shipmentPdf.worker';

export const CLIENT_PDF_TEMPLATE_VERSION = 5;

export interface ClientPdfGenerationResult {
  bytes: Uint8Array;
  source: 'cache' | 'worker' | 'main-thread-fallback';
  cacheBackend?: PdfCacheBackendKind;
}

export interface ClientPdfGeneratorDeps {
  cache?: PdfCacheAdapter;
  createWorker?: () => WorkerLike | null;
  renderMainThread?: (input: {
    slip: CustomerSafeSlipData;
    fontsBaseUrl: string;
    businessLogoSrc?: string;
    bookifyLogoSrc?: string;
    isHi?: boolean;
  }) => Promise<Uint8Array>;
  resolveCustomerLogo?: (logoUrl: string, apiBaseUrl: string) => Promise<string | null>;
  resolveBookifyLogo?: (origin: string) => Promise<string | null>;
}

export interface WorkerLike {
  postMessage(message: ShipmentPdfWorkerRequest): void;
  onmessage: ((ev: MessageEvent<ShipmentPdfWorkerResponse>) => void) | null;
  onerror: ((ev: any) => void) | null;
  terminate?: () => void;
}

const inFlightSingleGenerations = new Map<string, Promise<ClientPdfGenerationResult | null>>();
let sharedWorker: WorkerLike | null = null;
let workerUnavailable = false;
let preloadPromise: Promise<void> | null = null;
let mainThreadFontsRegistered = false;
let reqCounter = 0;

function getOrigin(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return '';
}

function getApiBaseUrl(): string {
  return process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
}

function getFontsBaseUrl(originOverride?: string): string {
  const origin = originOverride ?? getOrigin();
  return origin ? `${origin}/fonts` : '/fonts';
}

function defaultCreateWorker(): WorkerLike | null {
  if (workerUnavailable || typeof Worker === 'undefined') return null;
  if (sharedWorker) return sharedWorker;
  try {
    const w = new Worker(new URL('../workers/shipmentPdf.worker.ts', import.meta.url), {
      type: 'module',
    });
    sharedWorker = w as unknown as WorkerLike;
    return sharedWorker;
  } catch {
    workerUnavailable = true;
    return null;
  }
}

async function defaultRenderMainThread(input: {
  slip: CustomerSafeSlipData;
  fontsBaseUrl: string;
  businessLogoSrc?: string;
  bookifyLogoSrc?: string;
  isHi?: boolean;
}): Promise<Uint8Array> {
  if (!mainThreadFontsRegistered) {
    registerBookifyPdfFonts(input.fontsBaseUrl);
    mainThreadFontsRegistered = true;
  }
  const blob = await renderSingleShipmentPdfBlob({
    slip: input.slip,
    isHi: input.isHi,
    businessLogoSrc: input.businessLogoSrc,
    bookifyLogoSrc: input.bookifyLogoSrc,
  });
  return new Uint8Array(await blob.arrayBuffer());
}

function renderViaWorker(
  worker: WorkerLike,
  payload: Omit<Extract<ShipmentPdfWorkerRequest, { type: 'RENDER_SINGLE' }>, 'type' | 'requestId'>,
  timeoutMs = 20_000
): Promise<Uint8Array> {
  const requestId = `pdf_req_${++reqCounter}`;
  return new Promise<Uint8Array>((resolve, reject) => {
    let settled = false;
    const prevOnMessage = worker.onmessage;
    const prevOnError = worker.onerror;

    const cleanup = () => {
      clearTimeout(timer);
      if (worker.onmessage === onMessage) worker.onmessage = prevOnMessage;
      if (worker.onerror === onError) worker.onerror = prevOnError;
    };

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new Error('PDF worker timed out'));
    }, timeoutMs);

    const onMessage = (ev: MessageEvent<ShipmentPdfWorkerResponse>) => {
      const msg = ev?.data;
      if (!msg || msg.type !== 'RESULT' || msg.requestId !== requestId) {
        prevOnMessage?.call(worker, ev);
        return;
      }
      if (settled) return;
      settled = true;
      cleanup();
      if (msg.ok) {
        resolve(new Uint8Array(msg.buffer));
      } else {
        reject(new Error(msg.error || 'Worker PDF render error'));
      }
    };

    const onError = (err: any) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(err instanceof Error ? err : new Error('PDF worker error'));
    };

    worker.onmessage = onMessage;
    worker.onerror = onError;
    worker.postMessage({
      type: 'RENDER_SINGLE',
      requestId,
      ...payload,
    });
  });
}

/**
 * Preloads the PDF worker / React PDF modules, fonts, and official Bookify logo after form interactivity.
 * Never generates any PDF or caches incomplete bookings.
 */
export function preloadClientPdfRuntime(deps: ClientPdfGeneratorDeps = {}): Promise<void> {
  if (preloadPromise) return preloadPromise;

  preloadPromise = (async () => {
    try {
      const origin = getOrigin();
      const fontsBaseUrl = getFontsBaseUrl(origin);
      const worker = (deps.createWorker ?? defaultCreateWorker)();
      if (worker) {
        worker.postMessage({ type: 'PRELOAD', fontsBaseUrl });
      } else {
        await import('@bookify/pdf-document').catch(() => {});
      }
      const bookifyResolver =
        deps.resolveBookifyLogo ??
        ((orig: string) =>
          resolveBrowserBookifyLogoDataUri({
            bookifyLogoPath: orig ? `${orig}/assets/bookify-navbar-logo.png` : '/assets/bookify-navbar-logo.png',
          }));
      await bookifyResolver(origin).catch(() => null);
    } catch {
      // Preload is best-effort
    }
  })();

  return preloadPromise;
}

export function buildBookingPdfCacheKey(
  booking: Record<string, any>,
  customerId?: string
): PdfCacheKeyInput | null {
  if (!booking || !booking.bookingId || !booking.pickupAddress || !booking.receiverAddress) {
    return null;
  }
  const resolvedCustId = String(
    customerId || booking.customerId || booking.customerCustomId || 'customer'
  );
  return {
    customerId: resolvedCustId,
    bookingId: String(booking.bookingId),
    bookingRevision: String(booking.updatedAt || booking.pdfGeneratedAt || booking.createdAt || '1'),
    templateVersion: CLIENT_PDF_TEMPLATE_VERSION,
    assetRevision: String(booking.senderBusiness?.businessLogoUrl || 'none'),
  };
}

/**
 * Generates (or returns cached/in-flight) a single shipment slip PDF from authoritative persisted booking data.
 * - Deduplicates concurrent calls (React Strict Mode, duplicate clicks, remounts, navigation).
 * - Uses Web Worker when available, with controlled main-thread fallback on worker failure.
 * - Persists completed PDF to P07 OPFS/IDB/Memory cache.
 * - Never throws/rejects in a way that invalidates or resubmits the booking.
 */
export async function generateAndCacheClientShipmentPdf(
  booking: Record<string, any>,
  options: {
    customerId?: string;
    apiBaseUrl?: string;
    isHi?: boolean;
    deps?: ClientPdfGeneratorDeps;
  } = {}
): Promise<ClientPdfGenerationResult | null> {
  const cacheKey = buildBookingPdfCacheKey(booking, options.customerId);
  if (!cacheKey) return null;

  const { namespace, safeKey } = buildDeterministicPdfCacheKey(cacheKey);
  const dedupKey = `${namespace}/${safeKey}`;

  const existing = inFlightSingleGenerations.get(dedupKey);
  if (existing) {
    return existing;
  }

  const task = (async (): Promise<ClientPdfGenerationResult | null> => {
    const cache = options.deps?.cache ?? pdfCache;
    try {
      // 1. Check P07 cache first (handles idempotent replay & remounts)
      const cached = await cache.get(cacheKey);
      if (cached && isValidPdfBytes(cached.bytes)) {
        return {
          bytes: cached.bytes,
          source: 'cache',
          cacheBackend: cached.backend,
        };
      }

      // 2. Map authoritative booking data through customer-safe allowlist
      const slip = toCustomerSafeSlipData(booking);
      const origin = getOrigin();
      const fontsBaseUrl = getFontsBaseUrl(origin);
      const apiBaseUrl = options.apiBaseUrl ?? getApiBaseUrl();

      const resolveCust =
        options.deps?.resolveCustomerLogo ??
        ((url: string, base: string) =>
          resolveBrowserCustomerLogoDataUri(url, { apiBaseUrl: base }));
      const resolveBookify =
        options.deps?.resolveBookifyLogo ??
        ((orig: string) =>
          resolveBrowserBookifyLogoDataUri({
            bookifyLogoPath: orig ? `${orig}/assets/bookify-navbar-logo.png` : '/assets/bookify-navbar-logo.png',
          }));

      const [businessLogoSrc, bookifyLogoSrc] = await Promise.all([
        slip.senderBusiness?.businessLogoUrl
          ? resolveCust(slip.senderBusiness.businessLogoUrl, apiBaseUrl).catch(() => null)
          : Promise.resolve(null),
        resolveBookify(origin).catch(() => null),
      ]);

      // 3. Render via Web Worker -> fallback to main-thread on failure
      let bytes: Uint8Array | null = null;
      let source: 'worker' | 'main-thread-fallback' = 'worker';

      const worker = (options.deps?.createWorker ?? defaultCreateWorker)();
      if (worker) {
        try {
          bytes = await renderViaWorker(worker, {
            fontsBaseUrl,
            slip,
            isHi: options.isHi,
            businessLogoSrc: businessLogoSrc ?? undefined,
            bookifyLogoSrc: bookifyLogoSrc ?? undefined,
          });
        } catch {
          workerUnavailable = true;
          sharedWorker = null;
          bytes = null;
        }
      }

      if (!bytes) {
        source = 'main-thread-fallback';
        const fallbackFn = options.deps?.renderMainThread ?? defaultRenderMainThread;
        bytes = await fallbackFn({
          slip,
          fontsBaseUrl,
          isHi: options.isHi,
          businessLogoSrc: businessLogoSrc ?? undefined,
          bookifyLogoSrc: bookifyLogoSrc ?? undefined,
        });
      }

      if (!isValidPdfBytes(bytes)) {
        return null;
      }

      // 4. Persist to P07 OPFS/IDB/Memory cache
      const writeRes = await cache.set(cacheKey, bytes);
      return {
        bytes,
        source,
        cacheBackend: writeRes.stored ? writeRes.backend : undefined,
      };
    } catch {
      // Never fail or invalidate the persisted booking if client PDF generation fails
      return null;
    } finally {
      inFlightSingleGenerations.delete(dedupKey);
    }
  })();

  inFlightSingleGenerations.set(dedupKey, task);
  return task;
}

export function getInFlightPdfGenerationKeys(): string[] {
  return Array.from(inFlightSingleGenerations.keys());
}

export function resetClientPdfGeneratorForTests(): void {
  inFlightSingleGenerations.clear();
  sharedWorker = null;
  workerUnavailable = false;
  preloadPromise = null;
  mainThreadFontsRegistered = false;
}
