import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const MAX_LOGO_BYTES = 2 * 1024 * 1024; // 2 MB

const UPLOADS_ROOT = process.env.BOOKIFY_UPLOADS_DIR
  ? path.resolve(process.env.BOOKIFY_UPLOADS_DIR)
  : fs.existsSync(path.resolve(process.cwd(), 'apps/api/package.json'))
    ? path.resolve(process.cwd(), 'apps/api/uploads')
    : path.resolve(process.cwd(), 'uploads');
const LOGOS_DIR = path.join(UPLOADS_ROOT, 'logos');
const PDFS_DIR = path.join(UPLOADS_ROOT, 'pdfs');
const EXCEL_DIR = path.join(UPLOADS_ROOT, 'excel');

export type LogoMimeType = 'image/png' | 'image/jpeg' | 'image/webp';

function ensureDir(dir: string): void {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function detectImageSignature(buf: Buffer): LogoMimeType | null {
  if (buf.length < 12) return null;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }

  // WEBP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }

  return null;
}

function extensionForMime(mime: LogoMimeType): string {
  switch (mime) {
    case 'image/png':
      return 'png';
    case 'image/jpeg':
      return 'jpg';
    case 'image/webp':
      return 'webp';
  }
}

export class LocalStorageService {
  private safeResolve(baseDir: string, fileName: string): string {
    const cleanName = path.basename(fileName);
    if (!cleanName || cleanName !== fileName || cleanName.includes('..')) {
      throw new Error('Invalid file path');
    }
    const resolved = path.resolve(baseDir, cleanName);
    if (!resolved.startsWith(baseDir + path.sep) && resolved !== baseDir) {
      throw new Error('Path traversal detected');
    }
    return resolved;
  }

  private async atomicWrite(targetPath: string, data: Buffer): Promise<void> {
    const dir = path.dirname(targetPath);
    ensureDir(dir);
    const tmpPath = `${targetPath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    await fs.promises.writeFile(tmpPath, data);
    await fs.promises.rename(tmpPath, targetPath);
  }

  /**
   * Validates and stores a customer business logo image.
   * Filename is prefixed with ownerKey so ownership can be verified on read.
   */
  async saveBusinessLogo(
    ownerKey: string,
    declaredMime: LogoMimeType,
    dataBase64: string
  ): Promise<{ fileName: string; url: string; mimeType: LogoMimeType; size: number }> {
    const stripped = dataBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '').trim();
    const buf = Buffer.from(stripped, 'base64');

    if (buf.length === 0) {
      throw new Error('Empty image payload');
    }
    if (buf.length > MAX_LOGO_BYTES) {
      throw new Error('Logo image exceeds maximum allowed size of 2 MB');
    }

    const detectedMime = detectImageSignature(buf);
    if (!detectedMime || detectedMime !== declaredMime) {
      throw new Error('Invalid or mismatched image signature. Only valid PNG, JPEG, and WEBP files are accepted.');
    }

    const safeOwner = ownerKey.replace(/[^a-zA-Z0-9_-]/g, '_');
    const ext = extensionForMime(detectedMime);
    const fileName = `${safeOwner}-${crypto.randomUUID()}.${ext}`;
    const targetPath = this.safeResolve(LOGOS_DIR, fileName);

    await this.atomicWrite(targetPath, buf);

    return {
      fileName,
      url: `/api/v1/customers/business-logo/${fileName}`,
      mimeType: detectedMime,
      size: buf.length,
    };
  }

  async readBusinessLogo(fileName: string): Promise<{ buffer: Buffer; mimeType: string } | null> {
    try {
      const targetPath = this.safeResolve(LOGOS_DIR, fileName);
      if (!fs.existsSync(targetPath)) return null;
      const buffer = await fs.promises.readFile(targetPath);
      const detected = detectImageSignature(buffer) || 'application/octet-stream';
      return { buffer, mimeType: detected };
    } catch {
      return null;
    }
  }

  resolveLogoPathFromUrl(logoUrl?: string): string | null {
    if (!logoUrl) return null;
    const match = logoUrl.match(/\/business-logo\/([a-zA-Z0-9_.-]+)$/);
    if (!match) return null;
    try {
      const resolved = this.safeResolve(LOGOS_DIR, match[1]);
      return fs.existsSync(resolved) ? resolved : null;
    } catch {
      return null;
    }
  }

  async saveBookingPdf(bookingId: string, pdfBuffer: Buffer): Promise<{ fileName: string; filePath: string }> {
    const safeId = bookingId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const fileName = `${safeId}.pdf`;
    const filePath = this.safeResolve(PDFS_DIR, fileName);
    await this.atomicWrite(filePath, pdfBuffer);
    return { fileName, filePath };
  }

  async readBookingPdf(bookingId: string): Promise<Buffer | null> {
    try {
      const safeId = bookingId.replace(/[^a-zA-Z0-9_-]/g, '_');
      const filePath = this.safeResolve(PDFS_DIR, `${safeId}.pdf`);
      if (!fs.existsSync(filePath)) return null;
      return await fs.promises.readFile(filePath);
    } catch {
      return null;
    }
  }

  async saveCustomerDailyExcel(customerId: string, dateKey: string, buffer: Buffer): Promise<string> {
    const safeCust = customerId.replace(/[^a-zA-Z0-9_-]/g, '_');
    const safeDate = dateKey.replace(/[^0-9-]/g, '');
    const fileName = `${safeCust}_${safeDate}.xlsx`;
    const filePath = this.safeResolve(EXCEL_DIR, fileName);
    await this.atomicWrite(filePath, buffer);
    return filePath;
  }
}

export const localStorageService = new LocalStorageService();
