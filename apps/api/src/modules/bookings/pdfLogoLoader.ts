import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import {
  CustomerSafeSlipData,
  detectLogoMimeFromBytes,
  toReactPdfImageDataUri,
} from '@bookify/pdf-document';
import { localStorageService } from '../storage/localStorage.service.js';

const execFileAsync = promisify(execFile);

const BOOKIFY_LOGO_CANDIDATE_PATHS = [
  path.resolve(process.cwd(), '../web/public/assets/bookify-navbar-logo.png'),
  path.resolve(process.cwd(), 'apps/web/public/assets/bookify-navbar-logo.png'),
];

let cachedBookifyLogoDataUri: string | null | undefined;

async function convertWebpFileToPngBuffer(filePath: string): Promise<Buffer | null> {
  try {
    const { stdout } = await execFileAsync(
      'ffmpeg',
      ['-v', 'error', '-i', filePath, '-f', 'image2', '-vcodec', 'png', 'pipe:1'],
      { encoding: 'buffer', maxBuffer: 5 * 1024 * 1024 }
    );
    if (Buffer.isBuffer(stdout) && stdout.length > 0) {
      return stdout;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Loads a customer business logo strictly from local storage using `LocalStorageService.resolveLogoPathFromUrl`.
 * Prevents arbitrary remote fetching and path traversal, and normalizes WEBP to PNG for `@react-pdf/renderer`.
 */
export async function loadServerCustomerLogoDataUri(logoUrl?: string | null): Promise<string | null> {
  if (!logoUrl) return null;
  const resolvedPath = localStorageService.resolveLogoPathFromUrl(logoUrl);
  if (!resolvedPath) return null;

  try {
    const bytes = await fs.promises.readFile(resolvedPath);
    const mime = detectLogoMimeFromBytes(bytes);
    if (!mime) return null;

    if (mime === 'image/webp') {
      const pngBuffer = await convertWebpFileToPngBuffer(resolvedPath);
      return pngBuffer ? toReactPdfImageDataUri(pngBuffer) : null;
    }

    return toReactPdfImageDataUri(bytes);
  } catch {
    return null;
  }
}

/**
 * Loads and caches the official Bookify PNG logo as a data URI for server-side PDF rendering.
 */
export async function loadServerBookifyLogoDataUri(): Promise<string | null> {
  if (cachedBookifyLogoDataUri !== undefined) {
    return cachedBookifyLogoDataUri;
  }

  for (const candidate of BOOKIFY_LOGO_CANDIDATE_PATHS) {
    try {
      if (!fs.existsSync(candidate)) continue;
      const bytes = await fs.promises.readFile(candidate);
      const uri = toReactPdfImageDataUri(bytes);
      if (uri) {
        cachedBookifyLogoDataUri = uri;
        return uri;
      }
    } catch {
      // Try next candidate
    }
  }

  cachedBookifyLogoDataUri = null;
  return null;
}

export interface ResolvedServerSlipLogos {
  bookifyLogoSrc: string | undefined;
  businessLogosByUrl: Record<string, string>;
}

/**
 * Deduplicates and resolves all customer logos + official Bookify logo for a batch of slips.
 */
export async function resolveServerSlipLogos(slips: CustomerSafeSlipData[]): Promise<ResolvedServerSlipLogos> {
  const bookifyLogoSrc = (await loadServerBookifyLogoDataUri()) ?? undefined;
  const uniqueUrls = Array.from(
    new Set(
      slips
        .map((s) => s.senderBusiness?.businessLogoUrl?.trim())
        .filter((u): u is string => Boolean(u))
    )
  );

  const businessLogosByUrl: Record<string, string> = {};
  await Promise.all(
    uniqueUrls.map(async (url) => {
      const resolved = await loadServerCustomerLogoDataUri(url);
      if (resolved) {
        businessLogosByUrl[url] = resolved;
      }
    })
  );

  return { bookifyLogoSrc, businessLogosByUrl };
}
