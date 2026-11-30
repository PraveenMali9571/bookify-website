import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import mongoose from 'mongoose';
import { BookingModel } from './booking.model.js';
import { localStorageService } from '../storage/localStorage.service.js';

export const PDF_LAYOUT_VERSION = 3;

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;
const PAGE_MARGIN = 20;
const CELL_GAP = 10;

const SVG_CANDIDATE_PATHS = [
  path.resolve(process.cwd(), '../web/public/assets/Black-and-White-Vintage-Border-Stationery-Paper-A4-Document.svg'),
  path.resolve(process.cwd(), 'apps/web/public/assets/Black-and-White-Vintage-Border-Stationery-Paper-A4-Document.svg'),
];

const BOOKIFY_LOGO_CANDIDATE_PATHS = [
  path.resolve(process.cwd(), '../web/public/assets/bookify-navbar-logo.png'),
  path.resolve(process.cwd(), 'apps/web/public/assets/bookify-navbar-logo.png'),
];

function findExistingFile(candidates: string[]): string | null {
  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  return null;
}

function isDisplayableValue(val: unknown): boolean {
  if (val === null || val === undefined) return false;
  if (typeof val === 'string') return val.trim().length > 0;
  if (Array.isArray(val)) return val.length > 0;
  if (typeof val === 'object') return Object.keys(val).length > 0;
  return true; // Preserves 0 and false
}

function formatDisplayValue(val: unknown): string {
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  return String(val ?? '');
}

function escapePdfText(text: string): string {
  const safe = String(text || '')
    .replace(/₹/g, 'Rs.')
    .replace(/×/g, 'x')
    .replace(/–/g, '-')
    .replace(/[^\x20-\x7E]/g, ' ');
  return safe.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
}

function wrapText(text: string, maxChars: number): string[] {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if (!current) {
      current = w;
    } else if (current.length + 1 + w.length <= maxChars) {
      current += ` ${w}`;
    } else {
      lines.push(current);
      current = w;
    }
    while (current.length > maxChars) {
      lines.push(current.slice(0, maxChars));
      current = current.slice(maxChars);
    }
  }
  if (current) lines.push(current);
  return lines;
}

function formatIstDateTime(booking: any): { day: string; date: string; time: string; dateTime: string } {
  const raw = booking?.createdAt ? new Date(booking.createdAt) : null;
  const validDate = raw && !isNaN(raw.getTime()) ? raw : null;

  const day = validDate
    ? new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short' }).format(validDate)
    : '';

  const date = booking?.dateKey
    ? String(booking.dateKey)
    : validDate
      ? new Intl.DateTimeFormat('en-CA', {
          timeZone: 'Asia/Kolkata',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }).format(validDate)
      : '';

  const time = validDate
    ? new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }).format(validDate)
    : '';

  return {
    day,
    date,
    time,
    dateTime: [date, time ? `${time} IST` : ''].filter(Boolean).join(' · '),
  };
}

function resolveCustomFieldSection(cf: any): 1 | 2 | 3 | 4 | 0 {
  const key = String(cf?.key || '');
  const m = key.match(/^sec([1-4])_/);
  if (m) return parseInt(m[1], 10) as 1 | 2 | 3 | 4;
  return 0;
}

/**
 * Compiles the supplied SVG <path> elements once into a PDF Form XObject stream
 * in the SVG's native 0..736 x 0..1041 coordinate space.
 */
let cachedSvgFormStream: string | null = null;
function getSvgFormStream(): string {
  if (cachedSvgFormStream !== null) return cachedSvgFormStream;
  const svgPath = findExistingFile(SVG_CANDIDATE_PATHS);
  if (!svgPath) {
    cachedSvgFormStream = '';
    return '';
  }

  try {
    const svgText = fs.readFileSync(svgPath, 'utf-8');
    const paths = [...svgText.matchAll(/<path\s+d="([^"]+)"/g)].map((m) => m[1]);
    const cmds: string[] = ['q', '0 0 0 rg'];

    const toX = (vx: number) => (vx * 0.1).toFixed(2);
    const toY = (vy: number) => (vy * 0.1).toFixed(2);

    for (const d of paths) {
      const tokens = d.match(/[a-zA-Z]|[-+]?\d*\.?\d+/g) || [];
      let i = 0;
      let cmd = '';
      let cx = 0;
      let cy = 0;
      let sx = 0;
      let sy = 0;

      while (i < tokens.length) {
        const tok = tokens[i];
        if (/^[a-zA-Z]$/.test(tok)) {
          cmd = tok;
          i++;
          if (cmd === 'z' || cmd === 'Z') {
            cmds.push('h');
            cx = sx;
            cy = sy;
          }
          continue;
        }

        if (cmd === 'M' || cmd === 'L') {
          cx = parseFloat(tokens[i++]);
          cy = parseFloat(tokens[i++]);
          if (cmd === 'M') {
            sx = cx;
            sy = cy;
            cmds.push(`${toX(cx)} ${toY(cy)} m`);
            cmd = 'L';
          } else {
            cmds.push(`${toX(cx)} ${toY(cy)} l`);
          }
        } else if (cmd === 'm' || cmd === 'l') {
          cx += parseFloat(tokens[i++]);
          cy += parseFloat(tokens[i++]);
          if (cmd === 'm') {
            sx = cx;
            sy = cy;
            cmds.push(`${toX(cx)} ${toY(cy)} m`);
            cmd = 'l';
          } else {
            cmds.push(`${toX(cx)} ${toY(cy)} l`);
          }
        } else if (cmd === 'C') {
          const x1 = parseFloat(tokens[i++]);
          const y1 = parseFloat(tokens[i++]);
          const x2 = parseFloat(tokens[i++]);
          const y2 = parseFloat(tokens[i++]);
          const x3 = parseFloat(tokens[i++]);
          const y3 = parseFloat(tokens[i++]);
          cx = x3;
          cy = y3;
          cmds.push(`${toX(x1)} ${toY(y1)} ${toX(x2)} ${toY(y2)} ${toX(x3)} ${toY(y3)} c`);
        } else if (cmd === 'c') {
          const x1 = cx + parseFloat(tokens[i++]);
          const y1 = cy + parseFloat(tokens[i++]);
          const x2 = cx + parseFloat(tokens[i++]);
          const y2 = cy + parseFloat(tokens[i++]);
          const x3 = cx + parseFloat(tokens[i++]);
          const y3 = cy + parseFloat(tokens[i++]);
          cx = x3;
          cy = y3;
          cmds.push(`${toX(x1)} ${toY(y1)} ${toX(x2)} ${toY(y2)} ${toX(x3)} ${toY(y3)} c`);
        } else {
          i++;
        }
      }
      cmds.push('f');
    }
    cmds.push('Q');
    cachedSvgFormStream = cmds.join('\n');
    return cachedSvgFormStream;
  } catch {
    cachedSvgFormStream = '';
    return '';
  }
}

/**
 * Renders the supplied vintage SVG border using 9-slice geometry (4 unstretched corners + 4 edge bands)
 * strictly around the outer perimeter (x, yBottom, w, h) with thickness B.
 * Center area (x+B .. x+w-B, yBottom+B .. yBottom+h-B) remains 100% clear.
 */
function buildNineSliceSvgBorder(
  x: number,
  yBottom: number,
  w: number,
  h: number,
  B: number,
  hasFormXObject: boolean
): string {
  if (!hasFormXObject) {
    return `q 1.2 w 0.15 0.15 0.15 RG ${x.toFixed(2)} ${yBottom.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S Q`;
  }

  // Verified active SVG bounds: x=[54..685], y=[54..991]; corner slice=115 SVG units
  const sxL = 54;
  const sxR = 570;
  const syB = 54;
  const syT = 876;
  const cSize = 115;
  const midSrcW = sxR - (sxL + cSize); // 401
  const midSrcH = syT - (syB + cSize); // 707

  const midDstW = Math.max(1, w - 2 * B);
  const midDstH = Math.max(1, h - 2 * B);

  const sliceCmd = (sx: number, sy: number, sw: number, sh: number, dx: number, dy: number, dw: number, dh: number) => {
    const scX = dw / sw;
    const scY = dh / sh;
    const tx = dx - sx * scX;
    const ty = dy - sy * scY;
    return [
      'q',
      `${dx.toFixed(2)} ${dy.toFixed(2)} ${dw.toFixed(2)} ${dh.toFixed(2)} re W n`,
      `${scX.toFixed(5)} 0 0 ${scY.toFixed(5)} ${tx.toFixed(2)} ${ty.toFixed(2)} cm`,
      '/BdrForm Do',
      'Q',
    ].join('\n');
  };

  return [
    // 4 Corners (unstretched 1:1)
    sliceCmd(sxL, syT, cSize, cSize, x, yBottom + h - B, B, B), // Top-Left
    sliceCmd(sxR, syT, cSize, cSize, x + w - B, yBottom + h - B, B, B), // Top-Right
    sliceCmd(sxL, syB, cSize, cSize, x, yBottom, B, B), // Bottom-Left
    sliceCmd(sxR, syB, cSize, cSize, x + w - B, yBottom, B, B), // Bottom-Right
    // 4 Edges
    sliceCmd(sxL + cSize, syT, midSrcW, cSize, x + B, yBottom + h - B, midDstW, B), // Top Edge
    sliceCmd(sxL + cSize, syB, midSrcW, cSize, x + B, yBottom, midDstW, B), // Bottom Edge
    sliceCmd(sxL, syB + cSize, cSize, midSrcH, x, yBottom + B, B, midDstH), // Left Edge
    sliceCmd(sxR, syB + cSize, cSize, midSrcH, x + w - B, yBottom + B, B, midDstH), // Right Edge
  ].join('\n');
}

interface PdfImageAsset {
  width: number;
  height: number;
  filter: 'FlateDecode' | 'DCTDecode';
  data: Buffer;
}

function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/**
 * Pure Node.js PNG & JPEG decoder (zero external dependencies).
 * Supports 8-bit RGB/RGBA/Grayscale/Grayscale+Alpha PNGs and baseline/progressive JPEGs.
 */
function loadImageForPdf(filePath: string): PdfImageAsset | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const buf = fs.readFileSync(filePath);
    if (buf.length < 12) return null;

    // JPEG: FF D8 FF
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
      let pos = 2;
      while (pos + 4 < buf.length) {
        while (pos < buf.length && buf[pos] === 0xff) pos++;
        if (pos >= buf.length) break;
        const marker = buf[pos++];
        if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd8)) continue;
        if (marker === 0xd9 || marker === 0xda) break;
        if (pos + 2 > buf.length) break;
        const segLen = buf.readUInt16BE(pos);
        if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
          const height = buf.readUInt16BE(pos + 3);
          const width = buf.readUInt16BE(pos + 5);
          return { width, height, filter: 'DCTDecode', data: buf };
        }
        pos += segLen;
      }
      return null;
    }

    // PNG: 89 50 4E 47
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
      let pos = 8;
      let width = 0;
      let height = 0;
      let bitDepth = 8;
      let colorType = 6;
      const idatChunks: Buffer[] = [];

      while (pos + 8 <= buf.length) {
        const len = buf.readUInt32BE(pos);
        const type = buf.subarray(pos + 4, pos + 8).toString('ascii');
        const chunkData = buf.subarray(pos + 8, pos + 8 + len);

        if (type === 'IHDR') {
          width = chunkData.readUInt32BE(0);
          height = chunkData.readUInt32BE(4);
          bitDepth = chunkData[8];
          colorType = chunkData[9];
        } else if (type === 'IDAT') {
          idatChunks.push(chunkData);
        } else if (type === 'IEND') {
          break;
        }
        pos += 12 + len;
      }

      if (!width || !height || bitDepth !== 8 || idatChunks.length === 0) return null;

      const channels =
        colorType === 6 ? 4 : colorType === 2 ? 3 : colorType === 4 ? 2 : colorType === 0 ? 1 : 0;
      if (channels === 0) return null;

      const raw = zlib.inflateSync(Buffer.concat(idatChunks));
      const stride = width * channels;
      const rgbOut = Buffer.alloc(width * height * 3);
      const prevRow = Buffer.alloc(stride);

      for (let y = 0; y < height; y++) {
        const rowStart = y * (stride + 1);
        const filterType = raw[rowStart];
        const currRow = Buffer.alloc(stride);

        for (let i = 0; i < stride; i++) {
          const xVal = raw[rowStart + 1 + i];
          const a = i >= channels ? currRow[i - channels] : 0;
          const b = prevRow[i];
          const c = i >= channels ? prevRow[i - channels] : 0;

          if (filterType === 0) currRow[i] = xVal;
          else if (filterType === 1) currRow[i] = (xVal + a) & 0xff;
          else if (filterType === 2) currRow[i] = (xVal + b) & 0xff;
          else if (filterType === 3) currRow[i] = (xVal + ((a + b) >> 1)) & 0xff;
          else if (filterType === 4) currRow[i] = (xVal + paethPredictor(a, b, c)) & 0xff;
        }

        for (let x = 0; x < width; x++) {
          const dst = (y * width + x) * 3;
          const src = x * channels;
          let r = 255;
          let g = 255;
          let b = 255;

          if (channels === 3) {
            r = currRow[src];
            g = currRow[src + 1];
            b = currRow[src + 2];
          } else if (channels === 4) {
            const alpha = currRow[src + 3] / 255;
            r = Math.round(currRow[src] * alpha + 255 * (1 - alpha));
            g = Math.round(currRow[src + 1] * alpha + 255 * (1 - alpha));
            b = Math.round(currRow[src + 2] * alpha + 255 * (1 - alpha));
          } else if (channels === 1) {
            r = g = b = currRow[src];
          } else if (channels === 2) {
            const alpha = currRow[src + 1] / 255;
            const v = Math.round(currRow[src] * alpha + 255 * (1 - alpha));
            r = g = b = v;
          }

          rgbOut[dst] = r;
          rgbOut[dst + 1] = g;
          rgbOut[dst + 2] = b;
        }
        currRow.copy(prevRow);
      }

      return {
        width,
        height,
        filter: 'FlateDecode',
        data: zlib.deflateSync(rgbOut),
      };
    }

    return null;
  } catch (err) {
    console.warn('[Bookify PDF] Failed to decode image asset:', filePath, err);
    return null;
  }
}

export class PdfService {
  private inFlightBookings = new Set<string>();
  private workerTimer: NodeJS.Timeout | null = null;

  /**
   * Renders one canonical compact shipment slip inside (x, yTop, boxWidth)
   * with 9-slice vintage SVG border strictly surrounding the outer perimeter.
   */
  private renderCompactSlipIntoBox(
    booking: any,
    x: number,
    yTop: number,
    boxWidth: number,
    compact: boolean,
    hasBorderForm: boolean,
    custLogoAlias: string | null,
    custLogoAsset: PdfImageAsset | null,
    bookifyLogoAlias: string | null,
    bookifyLogoAsset: PdfImageAsset | null
  ): { ops: string; usedHeight: number } {
    const ops: string[] = [];
    const scale = compact ? 0.74 : 1.0;
    const borderB = compact ? 18 : 26;
    const padX = borderB + (compact ? 6 : 10);
    const padY = borderB + (compact ? 5 : 8);

    const innerX = x + padX;
    const innerW = boxWidth - padX * 2;
    let cy = yTop - padY;

    const LABEL_RGB: [number, number, number] = [0.32, 0.22, 0.22];
    const VALUE_RGB: [number, number, number] = [0.06, 0.04, 0.04];
    const MAROON_RGB: [number, number, number] = [0.5, 0, 0.12];

    const drawText = (
      text: string,
      tx: number,
      ty: number,
      size = 8.5,
      bold = false,
      rgb: [number, number, number] = VALUE_RGB
    ) => {
      const fSize = (size * scale).toFixed(2);
      ops.push(
        `BT /${bold ? 'F2' : 'F1'} ${fSize} Tf ${rgb[0]} ${rgb[1]} ${rgb[2]} rg 1 0 0 1 ${tx.toFixed(2)} ${ty.toFixed(2)} Tm (${escapePdfText(text)}) Tj ET`
      );
    };

    const drawLabelValue = (
      label: string,
      value: string,
      tx: number,
      ty: number,
      size = 8.2
    ) => {
      const fSize = (size * scale).toFixed(2);
      const labelStr = `${label}: `;
      const labelW = labelStr.length * size * scale * 0.48;
      ops.push(
        `BT /F1 ${fSize} Tf ${LABEL_RGB[0]} ${LABEL_RGB[1]} ${LABEL_RGB[2]} rg 1 0 0 1 ${tx.toFixed(2)} ${ty.toFixed(2)} Tm (${escapePdfText(labelStr)}) Tj ET`
      );
      ops.push(
        `BT /F2 ${fSize} Tf ${VALUE_RGB[0]} ${VALUE_RGB[1]} ${VALUE_RGB[2]} rg 1 0 0 1 ${(tx + labelW).toFixed(2)} ${ty.toFixed(2)} Tm (${escapePdfText(value)}) Tj ET`
      );
    };

    const drawRect = (
      rx: number,
      ryBottom: number,
      rw: number,
      rh: number,
      strokeRgb: [number, number, number],
      lineWidth = 0.7,
      fillRgb?: [number, number, number]
    ) => {
      ops.push('q');
      ops.push(`${lineWidth} w ${strokeRgb[0]} ${strokeRgb[1]} ${strokeRgb[2]} RG`);
      if (fillRgb) {
        ops.push(`${fillRgb[0]} ${fillRgb[1]} ${fillRgb[2]} rg`);
        ops.push(`${rx.toFixed(2)} ${ryBottom.toFixed(2)} ${rw.toFixed(2)} ${rh.toFixed(2)} re B`);
      } else {
        ops.push(`${rx.toFixed(2)} ${ryBottom.toFixed(2)} ${rw.toFixed(2)} ${rh.toFixed(2)} re S`);
      }
      ops.push('Q');
    };

    // SECTION A: HEADER
    const { day, date, time, dateTime } = formatIstDateTime(booking);
    const bizName = booking.senderBusiness?.businessName?.trim() || '';
    const hasName = Boolean(bizName);
    const hasLogo = Boolean(custLogoAlias && custLogoAsset);

    const headerStartY = cy;
    let leftHeaderBottom = cy - 16 * scale;

    if (hasLogo && custLogoAlias && custLogoAsset) {
      const logoH = 26 * scale;
      const logoW = Math.min(72 * scale, (custLogoAsset.width / custLogoAsset.height) * logoH);
      ops.push(
        `q ${logoW.toFixed(2)} 0 0 ${logoH.toFixed(2)} ${innerX.toFixed(2)} ${(headerStartY - logoH + 5 * scale).toFixed(2)} cm /${custLogoAlias} Do Q`
      );
      if (hasName) {
        drawText(bizName.toUpperCase(), innerX + logoW + 6 * scale, headerStartY - 12 * scale, 10.5, true, MAROON_RGB);
      }
      leftHeaderBottom = headerStartY - logoH - 2 * scale;
    } else if (hasName) {
      drawText(bizName.toUpperCase(), innerX, headerStartY - 10 * scale, 11, true, MAROON_RGB);
      leftHeaderBottom = headerStartY - 18 * scale;
    } else {
      drawText(`${day}  ${date}`, innerX, headerStartY - 10 * scale, 9, true, VALUE_RGB);
      leftHeaderBottom = headerStartY - 16 * scale;
    }

    // Upper-Right: Compact normal-typography Booking ID & Date/Time
    const bookingIdStr = String(booking.bookingId || '');
    const metaRightX = innerX + innerW - (compact ? 92 : 128);
    drawText(bookingIdStr, metaRightX, headerStartY - 8 * scale, 8.5, true, VALUE_RGB);
    const rightTimeStr = hasLogo || hasName ? dateTime : `${time} IST`;
    drawText(rightTimeStr, metaRightX, headerStartY - 18 * scale, 7.5, false, LABEL_RGB);

    cy = Math.min(leftHeaderBottom, headerStartY - 22 * scale) - 4 * scale;
    ops.push(`0.6 w 0.4 0.3 0.3 RG ${innerX.toFixed(2)} ${cy.toFixed(2)} m ${(innerX + innerW).toFixed(2)} ${cy.toFixed(2)} l S`);
    cy -= 8 * scale;

    // SECTION B: ALWAYS TWO-COLUMN SENDER (LEFT) & RECEIVER (RIGHT)
    const colGap = 8 * scale;
    const colW = (innerW - colGap) / 2;
    const senderX = innerX;
    const receiverX = innerX + colW + colGap;

    const customFields: any[] = Array.isArray(booking.customFields)
      ? booking.customFields.filter((cf: any) => isDisplayableValue(cf?.label) && isDisplayableValue(cf?.value))
      : [];
    const sec1Fields = customFields.filter((f) => resolveCustomFieldSection(f) === 1);
    const sec2Fields = customFields.filter((f) => resolveCustomFieldSection(f) === 2);
    const sec3Fields = customFields.filter((f) => resolveCustomFieldSection(f) === 3);
    const sec4Fields = customFields.filter((f) => resolveCustomFieldSection(f) === 4);
    const legacyFields = customFields.filter((f) => resolveCustomFieldSection(f) === 0);

    const wrapMax = compact ? 22 : 34;
    const senderAddrStr = [
      booking.pickupAddress?.addressLine1,
      booking.pickupAddress?.addressLine2,
      booking.pickupAddress?.landmark,
    ]
      .filter(isDisplayableValue)
      .join(', ');
    const receiverAddrStr = [
      booking.receiverAddress?.addressLine1,
      booking.receiverAddress?.addressLine2,
      booking.receiverAddress?.landmark,
    ]
      .filter(isDisplayableValue)
      .join(', ');

    const wrappedSender = wrapText(senderAddrStr, wrapMax);
    const wrappedReceiver = wrapText(receiverAddrStr, wrapMax);
    const deliveryNoteLines = isDisplayableValue(booking.receiverAddress?.preferredTimeSlot)
      ? wrapText(String(booking.receiverAddress.preferredTimeSlot), wrapMax)
      : [];

    const lineH = 10 * scale;
    const senderLinesCount = 4 + wrappedSender.length + sec1Fields.length;
    const receiverLinesCount = 5 + wrappedReceiver.length + deliveryNoteLines.length + sec2Fields.length;
    const addrBoxH = Math.max(senderLinesCount, receiverLinesCount) * lineH + 14 * scale;

    const addrBottomY = cy - addrBoxH;
    drawRect(senderX, addrBottomY, colW, addrBoxH, [0.75, 0.7, 0.65], 0.6, [0.99, 0.98, 0.96]);
    drawRect(receiverX, addrBottomY, colW, addrBoxH, [0.15, 0.08, 0.08], 1.5, [1, 1, 1]);

    // Sender content
    let sy = cy - 10 * scale;
    drawText('FROM (SENDER)', senderX + 5, sy, 7.2, true, LABEL_RGB);
    sy -= lineH;
    drawText(
      `${booking.pickupAddress?.contactPerson || ''}${isDisplayableValue(booking.customerCustomId) ? ` (${booking.customerCustomId})` : ''}`,
      senderX + 5,
      sy,
      8.2,
      true,
      VALUE_RGB
    );
    sy -= lineH;
    for (const line of wrappedSender) {
      drawText(line, senderX + 5, sy, 7.8, false, VALUE_RGB);
      sy -= lineH;
    }
    drawText(
      `${booking.pickupAddress?.city || ''}, ${booking.pickupAddress?.state || ''} - ${booking.pickupAddress?.pincode || ''}`,
      senderX + 5,
      sy,
      7.8,
      true,
      VALUE_RGB
    );
    sy -= lineH;
    drawText(
      `${booking.pickupAddress?.mobile || ''}${isDisplayableValue(booking.pickupAddress?.alternateMobile) ? ` / ${booking.pickupAddress.alternateMobile}` : ''}`,
      senderX + 5,
      sy,
      7.8,
      false,
      VALUE_RGB
    );
    for (const cf of sec1Fields) {
      sy -= lineH;
      drawLabelValue(String(cf.label), formatDisplayValue(cf.value), senderX + 5, sy, 7.3);
    }

    // Receiver content (higher prominence + larger PIN)
    let ry = cy - 10 * scale;
    drawText('TO (RECIPIENT)', receiverX + 5, ry, 7.5, true, MAROON_RGB);
    ry -= lineH + 1;
    drawText(booking.receiverAddress?.contactPerson || '', receiverX + 5, ry, 10, true, VALUE_RGB);
    ry -= lineH;
    for (const line of wrappedReceiver) {
      drawText(line, receiverX + 5, ry, 8.2, false, VALUE_RGB);
      ry -= lineH;
    }
    drawText(
      `${booking.receiverAddress?.city || ''}, ${booking.receiverAddress?.state || ''}`,
      receiverX + 5,
      ry,
      8.2,
      true,
      VALUE_RGB
    );
    ry -= lineH + 2;
    drawText(`PIN: ${booking.receiverAddress?.pincode || ''}`, receiverX + 5, ry, 11.5, true, MAROON_RGB);
    ry -= lineH + 1;
    drawText(
      `Ph: ${booking.receiverAddress?.mobile || ''}${isDisplayableValue(booking.receiverAddress?.alternateMobile) ? ` / ${booking.receiverAddress.alternateMobile}` : ''}`,
      receiverX + 5,
      ry,
      8.2,
      true,
      VALUE_RGB
    );
    for (const nl of deliveryNoteLines) {
      ry -= lineH;
      drawText(nl, receiverX + 5, ry, 7.3, false, LABEL_RGB);
    }
    for (const cf of sec2Fields) {
      ry -= lineH;
      drawLabelValue(String(cf.label), formatDisplayValue(cf.value), receiverX + 5, ry, 7.3);
    }

    cy = addrBottomY - 9 * scale;

    // SECTION C: DIRECT TYPOGRAPHY-BASED SHIPMENT INFORMATION (No Individual Boxes)
    const billing = booking.shipmentBilling || {};
    const parcel = booking.parcel || {};
    const canonicalDeclared =
      billing.declaredValue !== undefined && billing.declaredValue !== null
        ? billing.declaredValue
        : parcel.declaredValueInr;

    const specs: Array<[string, string]> = [];
    if (isDisplayableValue(parcel.parcelType)) specs.push(['Type', formatDisplayValue(parcel.parcelType)]);
    if (isDisplayableValue(parcel.actualWeightKg)) specs.push(['Actual Wt', `${parcel.actualWeightKg} kg`]);
    if (isDisplayableValue(parcel.volumetricWeightKg)) specs.push(['Vol. Wt', `${parcel.volumetricWeightKg} kg`]);
    if (isDisplayableValue(parcel.chargeableWeightKg)) specs.push(['Chargeable', `${parcel.chargeableWeightKg} kg`]);
    if (isDisplayableValue(parcel.lengthCm)) {
      specs.push(['Dims', `${parcel.lengthCm}x${parcel.widthCm}x${parcel.heightCm} cm`]);
    }
    if (isDisplayableValue(billing.boxesCount)) specs.push(['Boxes', formatDisplayValue(billing.boxesCount)]);
    if (isDisplayableValue(billing.paymentMode)) specs.push(['Payment', formatDisplayValue(billing.paymentMode)]);
    if (billing.paymentMode === 'COD' && isDisplayableValue(billing.codAmount)) {
      specs.push(['COD Amt', `Rs. ${billing.codAmount}`]);
    }
    if (isDisplayableValue(canonicalDeclared)) specs.push(['Declared', `Rs. ${canonicalDeclared}`]);
    if (isDisplayableValue(billing.invoiceNumber)) specs.push(['Invoice', formatDisplayValue(billing.invoiceNumber)]);
    if (isDisplayableValue(billing.ewayBillNumber)) specs.push(['E-Way Bill', formatDisplayValue(billing.ewayBillNumber)]);

    for (const cf of [...sec3Fields, ...sec4Fields, ...legacyFields]) {
      specs.push([String(cf.label), formatDisplayValue(cf.value)]);
    }

    const specCols = compact ? 2 : 3;
    const specColW = innerW / specCols;
    const specRows = Math.ceil(specs.length / specCols);
    for (let idx = 0; idx < specs.length; idx++) {
      const col = idx % specCols;
      const row = Math.floor(idx / specCols);
      const sx = innerX + col * specColW;
      const syLine = cy - row * (11 * scale);
      drawLabelValue(specs[idx][0], specs[idx][1], sx, syLine, 8.2);
    }
    cy -= specRows * (11 * scale) + 2 * scale;

    if (isDisplayableValue(parcel.contentsDescription)) {
      const contentLines = wrapText(String(parcel.contentsDescription), compact ? 44 : 82);
      for (let i = 0; i < contentLines.length; i++) {
        if (i === 0) {
          drawLabelValue('Contents', contentLines[i], innerX, cy, 8.2);
        } else {
          drawText(contentLines[i], innerX, cy, 8.2, true, VALUE_RGB);
        }
        cy -= 10 * scale;
      }
    }

    // SECTION D: HANDLING INSTRUCTIONS (Only if non-empty)
    const handling: string[] = Array.isArray(booking.handlingInstructions)
      ? booking.handlingInstructions.filter(isDisplayableValue)
      : [];
    if (handling.length > 0) {
      cy -= 2 * scale;
      drawText(`Handling: ${handling.map((h) => h.replace(/_/g, ' ')).join(', ')}`, innerX, cy, 8, true, MAROON_RGB);
      cy -= 10 * scale;
    }

    // SECTION E: SIMPLIFIED FOOTER (Only Official Bookify Logo Bottom-Right)
    const logoH = 20 * scale;
    cy -= 3 * scale;
    if (bookifyLogoAlias && bookifyLogoAsset) {
      const logoW = Math.min(76 * scale, (bookifyLogoAsset.width / bookifyLogoAsset.height) * logoH);
      const logoX = innerX + innerW - logoW;
      ops.push(
        `q ${logoW.toFixed(2)} 0 0 ${logoH.toFixed(2)} ${logoX.toFixed(2)} ${(cy - logoH + 4).toFixed(2)} cm /${bookifyLogoAlias} Do Q`
      );
    }
    cy -= logoH;

    const slipBottomY = cy - padY;
    const usedHeight = yTop - slipBottomY;

    const borderCmds = buildNineSliceSvgBorder(x, slipBottomY, boxWidth, usedHeight, borderB, hasBorderForm);
    return { ops: `${borderCmds}\n${ops.join('\n')}`, usedHeight };
  }

  async generateShipmentSlipPdf(booking: any): Promise<Buffer> {
    return this.generateMultiPagePdf([booking], 'single');
  }

  async generateBulkShipmentSlipsPdf(bookings: any[]): Promise<Buffer> {
    return this.generateMultiPagePdf(bookings, 'bulk');
  }

  async generateBatchShipmentSlipsPdf(bookings: any[]): Promise<Buffer> {
    return this.generateBulkShipmentSlipsPdf(bookings);
  }

  private async generateMultiPagePdf(bookings: any[], mode: 'single' | 'bulk'): Promise<Buffer> {
    const svgFormStream = getSvgFormStream();
    const hasBorderForm = Boolean(svgFormStream);

    const bookifyLogoPath = findExistingFile(BOOKIFY_LOGO_CANDIDATE_PATHS);
    const bookifyLogoAsset = bookifyLogoPath ? loadImageForPdf(bookifyLogoPath) : null;

    const imageAssets: Array<{ alias: string; asset: PdfImageAsset }> = [];
    const logoAliasMap = new Map<string, { alias: string; asset: PdfImageAsset }>();

    let bookifyAlias: string | null = null;
    if (bookifyLogoAsset) {
      bookifyAlias = `Im${imageAssets.length + 1}`;
      imageAssets.push({ alias: bookifyAlias, asset: bookifyLogoAsset });
    }

    const getCustLogo = (booking: any): { alias: string | null; asset: PdfImageAsset | null } => {
      const url = booking?.senderBusiness?.businessLogoUrl;
      if (!url) return { alias: null, asset: null };
      if (logoAliasMap.has(url)) return logoAliasMap.get(url)!;
      const p = localStorageService.resolveLogoPathFromUrl(url);
      const asset = p ? loadImageForPdf(p) : null;
      if (!asset) return { alias: null, asset: null };
      const alias = `Im${imageAssets.length + 1}`;
      const entry = { alias, asset };
      imageAssets.push(entry);
      logoAliasMap.set(url, entry);
      return entry;
    };

    const pageStreams: string[] = [];

    if (mode === 'single') {
      const b = bookings[0];
      const cust = getCustLogo(b);
      const slipW = A4_WIDTH - PAGE_MARGIN * 2;
      const { ops } = this.renderCompactSlipIntoBox(
        b,
        PAGE_MARGIN,
        A4_HEIGHT - PAGE_MARGIN,
        slipW,
        false,
        hasBorderForm,
        cust.alias,
        cust.asset,
        bookifyAlias,
        bookifyLogoAsset
      );
      pageStreams.push(ops);
    } else {
      const cellW = (A4_WIDTH - PAGE_MARGIN * 2 - CELL_GAP) / 2;
      const maxRowH = (A4_HEIGHT - PAGE_MARGIN * 2 - CELL_GAP) / 2;

      let idx = 0;
      while (idx < bookings.length) {
        const pageOps: string[] = [];
        let rowTopY = A4_HEIGHT - PAGE_MARGIN;

        for (let row = 0; row < 2 && idx < bookings.length; row++) {
          const leftBooking = bookings[idx++];
          const leftCust = getCustLogo(leftBooking);
          const leftRendered = this.renderCompactSlipIntoBox(
            leftBooking,
            PAGE_MARGIN,
            rowTopY,
            cellW,
            true,
            hasBorderForm,
            leftCust.alias,
            leftCust.asset,
            bookifyAlias,
            bookifyLogoAsset
          );
          pageOps.push(leftRendered.ops);
          let rowUsedH = leftRendered.usedHeight;

          if (idx < bookings.length) {
            const rightBooking = bookings[idx++];
            const rightCust = getCustLogo(rightBooking);
            const rightRendered = this.renderCompactSlipIntoBox(
              rightBooking,
              PAGE_MARGIN + cellW + CELL_GAP,
              rowTopY,
              cellW,
              true,
              hasBorderForm,
              rightCust.alias,
              rightCust.asset,
              bookifyAlias,
              bookifyLogoAsset
            );
            pageOps.push(rightRendered.ops);
            rowUsedH = Math.max(rowUsedH, rightRendered.usedHeight);
          }

          rowTopY -= Math.max(rowUsedH, maxRowH * 0.65) + CELL_GAP;
        }

        pageStreams.push(pageOps.join('\n'));
      }
    }

    return this.assemblePdf(pageStreams, imageAssets, svgFormStream);
  }

  private assemblePdf(
    pageStreams: string[],
    imageAssets: Array<{ alias: string; asset: PdfImageAsset }>,
    svgFormStream: string
  ): Buffer {
    const objects: Array<{ id: number; body: Buffer }> = [];
    let nextId = 1;
    const allocId = () => nextId++;

    const catalogId = allocId();
    const pagesId = allocId();
    const fontRegularId = allocId();
    const fontBoldId = allocId();

    const xObjRefs: string[] = [];
    let borderFormId: number | null = null;
    if (svgFormStream) {
      borderFormId = allocId();
      xObjRefs.push(`/BdrForm ${borderFormId} 0 R`);
    }

    const imgIdMap = new Map<string, number>();
    for (const img of imageAssets) {
      const id = allocId();
      imgIdMap.set(img.alias, id);
      xObjRefs.push(`/${img.alias} ${id} 0 R`);
    }

    const xObjDict = xObjRefs.length > 0 ? `/XObject << ${xObjRefs.join(' ')} >>` : '';

    const pageIds: number[] = [];
    for (const streamStr of pageStreams) {
      const pageId = allocId();
      const contentId = allocId();
      pageIds.push(pageId);

      objects.push({
        id: pageId,
        body: Buffer.from(
          `<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${A4_WIDTH} ${A4_HEIGHT}] /Resources << /Font << /F1 ${fontRegularId} 0 R /F2 ${fontBoldId} 0 R >> ${xObjDict} >> /Contents ${contentId} 0 R >>`,
          'utf-8'
        ),
      });

      const compressed = zlib.deflateSync(Buffer.from(streamStr, 'utf-8'));
      objects.push({
        id: contentId,
        body: Buffer.concat([
          Buffer.from(`<< /Length ${compressed.length} /Filter /FlateDecode >>\nstream\n`, 'utf-8'),
          compressed,
          Buffer.from(`\nendstream`, 'utf-8'),
        ]),
      });
    }

    objects.push({ id: catalogId, body: Buffer.from(`<< /Type /Catalog /Pages ${pagesId} 0 R >>`, 'utf-8') });
    objects.push({
      id: pagesId,
      body: Buffer.from(`<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>`, 'utf-8'),
    });
    objects.push({ id: fontRegularId, body: Buffer.from(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>`, 'utf-8') });
    objects.push({ id: fontBoldId, body: Buffer.from(`<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>`, 'utf-8') });

    if (borderFormId && svgFormStream) {
      const compressedForm = zlib.deflateSync(Buffer.from(svgFormStream, 'utf-8'));
      objects.push({
        id: borderFormId,
        body: Buffer.concat([
          Buffer.from(
            `<< /Type /XObject /Subtype /Form /BBox [0 0 736 1041] /Length ${compressedForm.length} /Filter /FlateDecode >>\nstream\n`,
            'utf-8'
          ),
          compressedForm,
          Buffer.from(`\nendstream`, 'utf-8'),
        ]),
      });
    }

    for (const img of imageAssets) {
      const id = imgIdMap.get(img.alias)!;
      const header = Buffer.from(
        `<< /Type /XObject /Subtype /Image /Width ${img.asset.width} /Height ${img.asset.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /${img.asset.filter} /Length ${img.asset.data.length} >>\nstream\n`,
        'utf-8'
      );
      const footer = Buffer.from(`\nendstream`, 'utf-8');
      objects.push({ id, body: Buffer.concat([header, img.asset.data, footer]) });
    }

    objects.sort((a, b) => a.id - b.id);

    const chunks: Buffer[] = [Buffer.from('%PDF-1.4\n', 'utf-8')];
    const offsets: number[] = [0];
    let currentOffset = chunks[0].length;

    for (const obj of objects) {
      offsets.push(currentOffset);
      const prefix = Buffer.from(`${obj.id} 0 obj\n`, 'utf-8');
      const suffix = Buffer.from(`\nendobj\n`, 'utf-8');
      chunks.push(prefix, obj.body, suffix);
      currentOffset += prefix.length + obj.body.length + suffix.length;
    }

    const xrefOffset = currentOffset;
    let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
    for (let i = 1; i <= objects.length; i++) {
      xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
    }
    xref += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogId} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
    chunks.push(Buffer.from(xref, 'utf-8'));

    return Buffer.concat(chunks);
  }

  async processBookingPdf(bookingDocOrId: any): Promise<Buffer | null> {
    const isDbConnected = mongoose.connection.readyState === 1;
    const booking =
      typeof bookingDocOrId === 'string' && isDbConnected && Boolean(mongoose.connection.db)
        ? await BookingModel.findById(bookingDocOrId)
        : bookingDocOrId;

    if (!booking) return null;
    const lockKey = String(booking.bookingId || booking._id);
    if (this.inFlightBookings.has(lockKey)) {
      return null;
    }

    this.inFlightBookings.add(lockKey);
    try {
      const pdfBuffer = await this.generateShipmentSlipPdf(booking);
      await localStorageService.saveBookingPdf(booking.bookingId, pdfBuffer);

      if (
        isDbConnected &&
        Boolean(mongoose.connection.db) &&
        booking._id &&
        mongoose.Types.ObjectId.isValid(String(booking._id))
      ) {
        await BookingModel.findByIdAndUpdate(booking._id, {
          pdfStatus: 'READY',
          pdfUrl: `/api/v1/customers/bookings/${booking._id}/pdf`,
          pdfError: undefined,
          pdfGeneratedAt: new Date(),
          pdfLayoutVersion: PDF_LAYOUT_VERSION,
        });
      }
      return pdfBuffer;
    } catch (err: any) {
      if (
        isDbConnected &&
        Boolean(mongoose.connection.db) &&
        booking._id &&
        mongoose.Types.ObjectId.isValid(String(booking._id))
      ) {
        try {
          const nextAttempt = (booking.pdfAttemptCount || 0) + 1;
          const backoffMs = Math.min(15 * 60 * 1000, 30_000 * Math.pow(2, nextAttempt - 1));
          await BookingModel.findByIdAndUpdate(booking._id, {
            pdfStatus: 'FAILED',
            pdfAttemptCount: nextAttempt,
            pdfNextRetryAt: new Date(Date.now() + backoffMs),
            pdfError: err?.message || 'PDF generation failed',
          });
        } catch {
          // Ignore DB error in failure handler
        }
      }
      return null;
    } finally {
      this.inFlightBookings.delete(lockKey);
    }
  }

  startPdfWorker(): void {
    if (this.workerTimer) return;
    this.workerTimer = setInterval(async () => {
      if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) return;
      try {
        const now = new Date();
        const dueBookings = await BookingModel.find({
          customerId: { $exists: true },
          $or: [
            { pdfStatus: 'PENDING' },
            { pdfStatus: 'READY', pdfLayoutVersion: { $lt: PDF_LAYOUT_VERSION } },
            {
              pdfStatus: 'FAILED',
              pdfAttemptCount: { $lt: 5 },
              $or: [{ pdfNextRetryAt: { $lte: now } }, { pdfNextRetryAt: { $exists: false } }],
            },
          ],
        })
          .sort({ createdAt: 1 })
          .limit(5);

        for (const b of dueBookings) {
          await this.processBookingPdf(b);
        }
      } catch (err) {
        console.error('[Bookify PDF Worker] Poll error:', err);
      }
    }, 30_000);
  }

  stopPdfWorker(): void {
    if (this.workerTimer) {
      clearInterval(this.workerTimer);
      this.workerTimer = null;
    }
  }
}

export const pdfService = new PdfService();
