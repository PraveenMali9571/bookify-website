/// <reference lib="webworker" />

import {
  CustomerSafeSlipData,
  registerBookifyPdfFonts,
  renderBulkShipmentPdfBlob,
  renderSingleShipmentPdfBlob,
} from '@bookify/pdf-document';

export type ShipmentPdfWorkerRequest =
  | {
      type: 'PRELOAD';
      fontsBaseUrl: string;
    }
  | {
      type: 'RENDER_SINGLE';
      requestId: string;
      fontsBaseUrl: string;
      slip: CustomerSafeSlipData;
      isHi?: boolean;
      businessLogoSrc?: string;
      bookifyLogoSrc?: string;
    }
  | {
      type: 'RENDER_BULK';
      requestId: string;
      fontsBaseUrl: string;
      slips: CustomerSafeSlipData[];
      isHi?: boolean;
      bookifyLogoSrc?: string;
      businessLogosByUrl?: Record<string, string>;
    };

export type ShipmentPdfWorkerResponse =
  | { type: 'PRELOADED'; ok: true }
  | { type: 'RESULT'; requestId: string; ok: true; buffer: ArrayBuffer }
  | { type: 'RESULT'; requestId: string; ok: false; error: string };

let fontsInitialized = false;

function ensureWorkerFonts(fontsBaseUrl: string): void {
  if (fontsInitialized) return;
  registerBookifyPdfFonts(fontsBaseUrl);
  fontsInitialized = true;
}

self.onmessage = async (event: MessageEvent<ShipmentPdfWorkerRequest>) => {
  const msg = event.data;
  if (!msg || typeof msg !== 'object') return;

  if (msg.type === 'PRELOAD') {
    try {
      ensureWorkerFonts(msg.fontsBaseUrl);
      self.postMessage({ type: 'PRELOADED', ok: true } satisfies ShipmentPdfWorkerResponse);
    } catch {
      // Non-fatal preload failure
    }
    return;
  }

  if (msg.type === 'RENDER_SINGLE') {
    try {
      ensureWorkerFonts(msg.fontsBaseUrl);
      const blob = await renderSingleShipmentPdfBlob({
        slip: msg.slip,
        isHi: msg.isHi,
        businessLogoSrc: msg.businessLogoSrc,
        bookifyLogoSrc: msg.bookifyLogoSrc,
      });
      const buffer = await blob.arrayBuffer();
      self.postMessage(
        { type: 'RESULT', requestId: msg.requestId, ok: true, buffer } satisfies ShipmentPdfWorkerResponse,
        [buffer]
      );
    } catch (err: any) {
      self.postMessage({
        type: 'RESULT',
        requestId: msg.requestId,
        ok: false,
        error: err?.message || 'Worker single PDF render failed',
      } satisfies ShipmentPdfWorkerResponse);
    }
    return;
  }

  if (msg.type === 'RENDER_BULK') {
    try {
      ensureWorkerFonts(msg.fontsBaseUrl);
      const blob = await renderBulkShipmentPdfBlob({
        slips: msg.slips,
        isHi: msg.isHi,
        bookifyLogoSrc: msg.bookifyLogoSrc,
        businessLogosByUrl: msg.businessLogosByUrl,
      });
      const buffer = await blob.arrayBuffer();
      self.postMessage(
        { type: 'RESULT', requestId: msg.requestId, ok: true, buffer } satisfies ShipmentPdfWorkerResponse,
        [buffer]
      );
    } catch (err: any) {
      self.postMessage({
        type: 'RESULT',
        requestId: msg.requestId,
        ok: false,
        error: err?.message || 'Worker bulk PDF render failed',
      } satisfies ShipmentPdfWorkerResponse);
    }
  }
};
