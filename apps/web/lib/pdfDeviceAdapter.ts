/**
 * Bookify Reusable PDF Device Download, Optional Folder Permission, and Print Adapter
 *
 * - Operates strictly on already-generated, validated `%PDF-` bytes (zero regeneration).
 * - Supports:
 *   1. Native Blob download (Chrome, Firefox, Edge, Android, iOS Safari Save-to-Files)
 *   2. Optional customer-selected Bookify folder via File System Access API (`showDirectoryPicker`)
 *      with explicit `readwrite` permission verification and post-write byte-size verification
 *   3. Actual PDF printing via hidden PDF `<iframe>` with clean fallback (`window.print()` on PDF.js canvases)
 * - Never touches or deletes user-downloaded files during cache cleanup.
 */

import { computeBytesChecksum, isValidPdfBytes } from './pdfCache';

export type FolderPermissionStatus = 'granted' | 'denied' | 'prompt' | 'unsupported';

export interface FileSystemFileHandleLike {
  createWritable(): Promise<{
    write(data: Uint8Array | Blob): Promise<void>;
    close(): Promise<void>;
  }>;
  getFile(): Promise<{ size: number }>;
}

export interface FileSystemDirectoryHandleLike {
  name?: string;
  queryPermission?: (desc: { mode: 'read' | 'readwrite' }) => Promise<'granted' | 'denied' | 'prompt'>;
  requestPermission?: (desc: { mode: 'read' | 'readwrite' }) => Promise<'granted' | 'denied' | 'prompt'>;
  getFileHandle(name: string, opts?: { create?: boolean }): Promise<FileSystemFileHandleLike>;
}

export type SavePdfResult =
  | {
      ok: true;
      method: 'fs-access-folder';
      fileName: string;
      checksum: string;
      verifiedBytes: number;
      folderName?: string;
    }
  | {
      ok: true;
      method: 'blob-download' | 'ios-open-tab';
      fileName: string;
      checksum: string;
      fallbackReason?: 'unsupported' | 'permission-denied' | 'permission-revoked' | 'write-failed';
    }
  | {
      ok: false;
      reason: 'invalid-pdf' | 'cancelled' | 'permission-denied' | 'error';
      message: string;
    };

export interface PrintPdfResult {
  ok: boolean;
  method: 'pdf-iframe' | 'window-print-fallback' | 'open-tab-fallback';
  checksum: string;
}

export interface PdfDeviceAdapterDeps {
  userAgent?: string;
  showDirectoryPicker?: (opts?: any) => Promise<FileSystemDirectoryHandleLike>;
  createObjectURL?: (blob: Blob) => string;
  revokeObjectURL?: (url: string) => void;
  triggerAnchorDownload?: (url: string, fileName: string) => boolean;
  openWindow?: (url: string) => any;
  printViaIframe?: (blobUrl: string) => Promise<boolean>;
  printViaWindow?: () => void;
}

export function buildBookingPdfFilename(bookingId?: string | null): string {
  const safe = String(bookingId || 'shipment-slip')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${safe || 'shipment-slip'}.pdf`;
}

export function buildBulkPdfFilename(dateKey?: string | null): string {
  const safeDate = String(dateKey || new Date().toISOString().slice(0, 10))
    .trim()
    .replace(/[^0-9_-]/g, '_');
  return `Bookify_Bulk_Slips_${safeDate}.pdf`;
}

export function detectBrowserPlatform(userAgent?: string) {
  const ua = userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  const isIos = /iPad|iPhone|iPod/i.test(ua) || (/Macintosh/i.test(ua) && /Mobile/i.test(ua));
  const isSafari = /Safari/i.test(ua) && !/Chrome|CriOS|FxiOS|EdgiOS|Android/i.test(ua);
  const isFirefox = /Firefox|FxiOS/i.test(ua);
  const isAndroid = /Android/i.test(ua);
  return {
    isIos,
    isIosSafari: isIos && isSafari,
    isFirefox,
    isAndroid,
  };
}

export function isFolderPickerSupported(deps: PdfDeviceAdapterDeps = {}): boolean {
  if (deps.showDirectoryPicker) return true;
  return typeof window !== 'undefined' && typeof (window as any).showDirectoryPicker === 'function';
}

export async function verifyDirectoryWritePermission(
  dirHandle: FileSystemDirectoryHandleLike,
  requestIfPrompt = true
): Promise<FolderPermissionStatus> {
  try {
    if (typeof dirHandle.queryPermission === 'function') {
      const current = await dirHandle.queryPermission({ mode: 'readwrite' });
      if (current === 'granted') return 'granted';
      if (current === 'denied') return 'denied';
    }
    if (requestIfPrompt && typeof dirHandle.requestPermission === 'function') {
      const requested = await dirHandle.requestPermission({ mode: 'readwrite' });
      return requested === 'granted' ? 'granted' : 'denied';
    }
    return typeof dirHandle.queryPermission === 'function' ? 'prompt' : 'granted';
  } catch {
    return 'denied';
  }
}

export async function selectOptionalBookifyFolder(
  deps: PdfDeviceAdapterDeps = {}
): Promise<{ handle: FileSystemDirectoryHandleLike | null; status: 'selected' | 'cancelled' | 'unsupported' | 'denied' }> {
  const picker =
    deps.showDirectoryPicker ??
    (typeof window !== 'undefined' ? (window as any).showDirectoryPicker : undefined);

  if (typeof picker !== 'function') {
    return { handle: null, status: 'unsupported' };
  }

  try {
    const handle = await picker({ id: 'bookify-shipment-slips', mode: 'readwrite' });
    if (!handle) return { handle: null, status: 'cancelled' };
    const perm = await verifyDirectoryWritePermission(handle, true);
    if (perm !== 'granted') {
      return { handle: null, status: 'denied' };
    }
    return { handle, status: 'selected' };
  } catch (err: any) {
    if (err?.name === 'AbortError') {
      return { handle: null, status: 'cancelled' };
    }
    return { handle: null, status: 'denied' };
  }
}

function defaultTriggerAnchorDownload(url: string, fileName: string): boolean {
  if (typeof document === 'undefined') return false;
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  a.remove();
  return true;
}

function defaultPrintViaIframe(blobUrl: string): Promise<boolean> {
  if (typeof document === 'undefined') return Promise.resolve(false);
  return new Promise<boolean>((resolve) => {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.setAttribute('aria-hidden', 'true');

    let settled = false;
    const cleanup = (ok: boolean) => {
      if (settled) return;
      settled = true;
      setTimeout(() => {
        try {
          iframe.remove();
        } catch {}
      }, 2000);
      resolve(ok);
    };

    const timer = setTimeout(() => cleanup(false), 5000);

    iframe.onload = () => {
      clearTimeout(timer);
      try {
        const win = iframe.contentWindow;
        if (!win || typeof win.print !== 'function') {
          cleanup(false);
          return;
        }
        win.focus();
        win.print();
        cleanup(true);
      } catch {
        cleanup(false);
      }
    };

    iframe.onerror = () => {
      clearTimeout(timer);
      cleanup(false);
    };

    iframe.src = blobUrl;
    document.body.appendChild(iframe);
  });
}

/**
 * Saves exact pre-generated PDF bytes to either an optional user-authorized folder
 * (with post-write size verification) or via native browser Blob download.
 */
export async function savePdfBytesToDevice(
  bytes: Uint8Array,
  fileName: string,
  options: {
    folderHandle?: FileSystemDirectoryHandleLike | null;
    fallbackToDownloadOnFolderFailure?: boolean;
    deps?: PdfDeviceAdapterDeps;
  } = {}
): Promise<SavePdfResult> {
  if (!isValidPdfBytes(bytes)) {
    return {
      ok: false,
      reason: 'invalid-pdf',
      message: 'PDF bytes are missing or invalid.',
    };
  }

  const checksum = computeBytesChecksum(bytes);
  const deps = options.deps ?? {};
  const fallbackOnErr = options.fallbackToDownloadOnFolderFailure ?? true;
  let fallbackReason: 'unsupported' | 'permission-denied' | 'permission-revoked' | 'write-failed' | undefined;

  // 1. Optional customer-selected Bookify folder (File System Access API)
  if (options.folderHandle) {
    const perm = await verifyDirectoryWritePermission(options.folderHandle, true);
    if (perm === 'granted') {
      try {
        const copy = new Uint8Array(bytes.byteLength);
        copy.set(bytes);
        const fileHandle = await options.folderHandle.getFileHandle(fileName, { create: true });
        const writable = await fileHandle.createWritable();
        await writable.write(copy);
        await writable.close();

        // Verify actual file write before reporting verified folder save
        const verified = await fileHandle.getFile();
        if (verified && verified.size === bytes.byteLength) {
          return {
            ok: true,
            method: 'fs-access-folder',
            fileName,
            checksum,
            verifiedBytes: verified.size,
            folderName: options.folderHandle.name,
          };
        }
        fallbackReason = 'write-failed';
      } catch {
        fallbackReason = 'write-failed';
      }
    } else {
      fallbackReason = perm === 'denied' ? 'permission-revoked' : 'permission-denied';
    }

    if (!fallbackOnErr) {
      return {
        ok: false,
        reason: 'permission-denied',
        message: 'Folder write permission was denied or revoked.',
      };
    }
  }

  // 2. Native Blob download (with iOS Save-to-Files / browser fallback)
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy], { type: 'application/pdf' });
  const createUrl =
    deps.createObjectURL ??
    (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
      ? (b: Blob) => URL.createObjectURL(b)
      : null);
  const revokeUrl =
    deps.revokeObjectURL ??
    (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function'
      ? (u: string) => URL.revokeObjectURL(u)
      : () => {});

  if (!createUrl) {
    return {
      ok: false,
      reason: 'error',
      message: 'Browser Blob URL API is unavailable.',
    };
  }

  const url = createUrl(blob);
  const platform = detectBrowserPlatform(deps.userAgent);
  const triggerAnchor = deps.triggerAnchorDownload ?? defaultTriggerAnchorDownload;
  const openWin =
    deps.openWindow ??
    (typeof window !== 'undefined' ? (u: string) => window.open(u, '_blank', 'noopener') : undefined);

  try {
    const clicked = triggerAnchor(url, fileName);
    if (clicked) {
      return {
        ok: true,
        method: 'blob-download',
        fileName,
        checksum,
        fallbackReason,
      };
    }

    if (platform.isIosSafari && openWin) {
      openWin(url);
      return {
        ok: true,
        method: 'ios-open-tab',
        fileName,
        checksum,
        fallbackReason,
      };
    }

    return {
      ok: false,
      reason: 'error',
      message: 'Unable to initiate browser download.',
    };
  } finally {
    const revokeDelayMs = platform.isIosSafari ? 60_000 : 10_000;
    setTimeout(() => {
      try {
        revokeUrl(url);
      } catch {}
    }, revokeDelayMs);
  }
}

/**
 * Prints the exact pre-generated PDF bytes via hidden PDF iframe,
 * falling back cleanly to `window.print()` (which prints PdfDocumentViewer's rendered canvases)
 * or opening the PDF in a new tab on browsers where embedded iframe printing is unsupported.
 */
export async function printPdfBytes(
  bytes: Uint8Array,
  deps: PdfDeviceAdapterDeps = {}
): Promise<PrintPdfResult> {
  if (!isValidPdfBytes(bytes)) {
    throw new Error('Cannot print invalid PDF bytes');
  }
  const checksum = computeBytesChecksum(bytes);
  const platform = detectBrowserPlatform(deps.userAgent);

  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  const blob = new Blob([copy], { type: 'application/pdf' });
  const createUrl =
    deps.createObjectURL ??
    (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
      ? (b: Blob) => URL.createObjectURL(b)
      : null);
  const revokeUrl =
    deps.revokeObjectURL ??
    (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function'
      ? (u: string) => URL.revokeObjectURL(u)
      : () => {});

  // iOS Safari & some Android browsers block hidden iframe PDF printing -> use window.print() on rendered PDF.js canvases
  if (createUrl && !platform.isIos && !platform.isAndroid) {
    const url = createUrl(blob);
    try {
      const iframePrint = deps.printViaIframe ?? defaultPrintViaIframe;
      const printed = await iframePrint(url);
      if (printed) {
        return { ok: true, method: 'pdf-iframe', checksum };
      }
    } finally {
      setTimeout(() => {
        try {
          revokeUrl(url);
        } catch {}
      }, 15_000);
    }
  }

  const winPrint =
    deps.printViaWindow ?? (typeof window !== 'undefined' ? () => window.print() : undefined);
  if (winPrint) {
    winPrint();
    return { ok: true, method: 'window-print-fallback', checksum };
  }

  return { ok: false, method: 'open-tab-fallback', checksum };
}
