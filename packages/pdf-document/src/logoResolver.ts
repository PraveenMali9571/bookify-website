export type SupportedLogoMime = 'image/png' | 'image/jpeg' | 'image/webp';

const ALLOWED_LOGO_PATH_RE = /\/business-logo\/([a-zA-Z0-9_.-]+)$/;

/**
 * Extracts a safe logo filename from a Bookify business-logo API URL.
 * Rejects arbitrary remote URLs, query-smuggled paths, and path traversal segments.
 */
export function extractSafeBusinessLogoFileName(logoUrl?: string | null): string | null {
  if (!logoUrl || typeof logoUrl !== 'string') return null;
  const trimmed = logoUrl.trim();
  if (!trimmed) return null;

  // Allow relative `/api/v1/customers/business-logo/<file>` or same-origin URL ending in `/business-logo/<file>`
  let pathname = trimmed;
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      pathname = new URL(trimmed).pathname;
    } catch {
      return null;
    }
  } else if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    // Reject file:, data:, javascript:, etc.
    return null;
  }

  const match = pathname.match(ALLOWED_LOGO_PATH_RE);
  if (!match) return null;
  const fileName = match[1];
  if (!fileName || fileName.includes('..') || fileName.includes('/') || fileName.includes('\\')) {
    return null;
  }
  return fileName;
}

/**
 * Detects image MIME type strictly from magic bytes (PNG, JPEG, WEBP).
 */
export function detectLogoMimeFromBytes(bytes: Uint8Array): SupportedLogoMime | null {
  if (!bytes || bytes.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // WEBP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }

  return null;
}

/**
 * Encodes bytes into base64 in both Node.js and browser/WebWorker environments.
 */
export function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

/**
 * Converts raw PNG or JPEG bytes to a `@react-pdf/renderer`-compatible data URI.
 * Returns null for WEBP (must be normalized to PNG first) or unsupported bytes.
 */
export function toReactPdfImageDataUri(bytes: Uint8Array): string | null {
  const mime = detectLogoMimeFromBytes(bytes);
  if (mime !== 'image/png' && mime !== 'image/jpeg') {
    return null;
  }
  return `data:${mime};base64,${bytesToBase64(bytes)}`;
}

async function defaultBrowserWebpToPngDataUri(bytes: Uint8Array): Promise<string | null> {
  if (typeof createImageBitmap !== 'function') return null;
  try {
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const blob = new Blob([copy], { type: 'image/webp' });
    const bitmap = await createImageBitmap(blob);
    try {
      if (typeof OffscreenCanvas !== 'undefined') {
        const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;
        ctx.drawImage(bitmap, 0, 0);
        const pngBlob = await canvas.convertToBlob({ type: 'image/png' });
        const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());
        return toReactPdfImageDataUri(pngBytes);
      }
      if (typeof document !== 'undefined') {
        const canvas = document.createElement('canvas');
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;
        ctx.drawImage(bitmap, 0, 0);
        return canvas.toDataURL('image/png');
      }
      return null;
    } finally {
      if (typeof bitmap.close === 'function') bitmap.close();
    }
  } catch {
    return null;
  }
}

export interface BrowserLogoResolverOptions {
  /** Base API URL (e.g. http://localhost:5000/api/v1) */
  apiBaseUrl: string;
  /** Optional customer/admin bearer token when cookies are not used */
  authToken?: string | null;
  /** Optional custom fetch implementation for testing */
  fetchImpl?: typeof fetch;
  /** Optional custom WEBP->PNG normalizer for testing */
  webpToPngDataUri?: (bytes: Uint8Array) => Promise<string | null>;
  /** Same-origin path for official Bookify logo */
  bookifyLogoPath?: string;
}

const browserLogoCache = new Map<string, string | null>();

export function clearBrowserLogoCache(): void {
  browserLogoCache.clear();
}

/**
 * Resolves an authenticated customer business logo URL in browser / Web Worker environments.
 * - Rejects arbitrary remote URLs and path traversal.
 * - Sends `credentials: 'include'` (and optional Bearer token) so authenticated endpoints succeed.
 * - Normalizes WEBP to PNG via OffscreenCanvas/Canvas for `@react-pdf/renderer` compatibility.
 */
export async function resolveBrowserCustomerLogoDataUri(
  logoUrl: string | undefined | null,
  options: BrowserLogoResolverOptions
): Promise<string | null> {
  const fileName = extractSafeBusinessLogoFileName(logoUrl);
  if (!fileName) return null;

  const cacheKey = `cust:${fileName}`;
  if (browserLogoCache.has(cacheKey)) {
    return browserLogoCache.get(cacheKey) ?? null;
  }

  const fetchFn = options.fetchImpl ?? (typeof fetch === 'function' ? fetch : null);
  if (!fetchFn) return null;

  const apiOrigin = options.apiBaseUrl.replace(/\/api\/v1\/?$/, '');
  const targetUrl = `${apiOrigin}/api/v1/customers/business-logo/${encodeURIComponent(fileName)}`;

  try {
    const headers: Record<string, string> = {};
    if (options.authToken) {
      headers.Authorization = `Bearer ${options.authToken}`;
    }
    const res = await fetchFn(targetUrl, {
      credentials: 'include',
      headers,
    });
    if (!res.ok) {
      browserLogoCache.set(cacheKey, null);
      return null;
    }
    const bytes = new Uint8Array(await res.arrayBuffer());
    const mime = detectLogoMimeFromBytes(bytes);
    if (!mime) {
      browserLogoCache.set(cacheKey, null);
      return null;
    }

    let dataUri: string | null = null;
    if (mime === 'image/webp') {
      const normalizer = options.webpToPngDataUri ?? defaultBrowserWebpToPngDataUri;
      dataUri = await normalizer(bytes);
    } else {
      dataUri = toReactPdfImageDataUri(bytes);
    }

    browserLogoCache.set(cacheKey, dataUri);
    return dataUri;
  } catch {
    return null;
  }
}

/**
 * Resolves the official Bookify logo in browser / Web Worker environments.
 */
export async function resolveBrowserBookifyLogoDataUri(
  options?: Pick<BrowserLogoResolverOptions, 'fetchImpl' | 'bookifyLogoPath'>
): Promise<string | null> {
  const assetPath = options?.bookifyLogoPath || '/assets/bookify-navbar-logo.png';
  const cacheKey = `bookify:${assetPath}`;
  if (browserLogoCache.has(cacheKey)) {
    return browserLogoCache.get(cacheKey) ?? null;
  }

  const fetchFn = options?.fetchImpl ?? (typeof fetch === 'function' ? fetch : null);
  if (!fetchFn) return null;

  try {
    const res = await fetchFn(assetPath);
    if (!res.ok) {
      browserLogoCache.set(cacheKey, null);
      return null;
    }
    const bytes = new Uint8Array(await res.arrayBuffer());
    const dataUri = toReactPdfImageDataUri(bytes);
    browserLogoCache.set(cacheKey, dataUri);
    return dataUri;
  } catch {
    return null;
  }
}
