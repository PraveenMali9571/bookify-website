import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import {
  registerBookifyPdfFonts,
  renderBulkShipmentPdfBuffer,
  renderSingleShipmentPdfBuffer,
  toCustomerSafeSlipData,
} from '@bookify/pdf-document';
import { BookingModel } from './booking.model.js';
import { localStorageService } from '../storage/localStorage.service.js';
import { resolveServerSlipLogos } from './pdfLogoLoader.js';

export const PDF_LAYOUT_VERSION = 5;
export const DIRECT_BULK_PDF_THRESHOLD = 50;
export const MAX_BULK_PDF_SLIPS = 200;
const MAX_CONCURRENT_BULK_RENDERS = 2;

const FONT_CANDIDATE_DIRS = [
  path.resolve(process.cwd(), '../web/public/fonts'),
  path.resolve(process.cwd(), 'apps/web/public/fonts'),
];

let fontsRegistered = false;

function ensureServerFontsRegistered(): void {
  if (fontsRegistered) return;
  for (const dir of FONT_CANDIDATE_DIRS) {
    if (fs.existsSync(path.join(dir, 'LiberationSans-Regular.ttf'))) {
      registerBookifyPdfFonts(dir);
      fontsRegistered = true;
      return;
    }
  }
}

export class PdfService {
  private workerTimer: NodeJS.Timeout | null = null;
  private inFlightBookings = new Set<string>();
  private activeBulkRenders = 0;
  private bulkWaitQueue: Array<() => void> = [];

  private async acquireBulkSlot(): Promise<void> {
    if (this.activeBulkRenders < MAX_CONCURRENT_BULK_RENDERS) {
      this.activeBulkRenders++;
      return;
    }
    await new Promise<void>((resolve) => {
      this.bulkWaitQueue.push(() => {
        this.activeBulkRenders++;
        resolve();
      });
    });
  }

  private releaseBulkSlot(): void {
    this.activeBulkRenders = Math.max(0, this.activeBulkRenders - 1);
    const next = this.bulkWaitQueue.shift();
    if (next) next();
  }

  async generateShipmentSlipPdf(booking: any): Promise<Buffer> {
    ensureServerFontsRegistered();
    const slip = toCustomerSafeSlipData(booking);
    const { bookifyLogoSrc, businessLogosByUrl } = await resolveServerSlipLogos([slip]);
    const bizUrl = slip.senderBusiness?.businessLogoUrl;

    return renderSingleShipmentPdfBuffer({
      slip,
      businessLogoSrc: bizUrl ? businessLogosByUrl[bizUrl] : undefined,
      bookifyLogoSrc,
    });
  }

  async generateBulkShipmentSlipsPdf(bookings: any[]): Promise<Buffer> {
    const list = Array.isArray(bookings) ? bookings : [];
    if (list.length > MAX_BULK_PDF_SLIPS) {
      throw new Error(`Bulk PDF limit is ${MAX_BULK_PDF_SLIPS} slips per request.`);
    }
    await this.acquireBulkSlot();
    try {
      ensureServerFontsRegistered();
      const slips = list.map((b) => toCustomerSafeSlipData(b));
      const { bookifyLogoSrc, businessLogosByUrl } = await resolveServerSlipLogos(slips);

      return await renderBulkShipmentPdfBuffer({
        slips,
        bookifyLogoSrc,
        businessLogosByUrl,
      });
    } finally {
      this.releaseBulkSlot();
    }
  }

  async generateBatchShipmentSlipsPdf(bookings: any[]): Promise<Buffer> {
    return this.generateBulkShipmentSlipsPdf(bookings);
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

  isRoutineServerPdfEnabled(): boolean {
    return process.env.ENABLE_ROUTINE_SERVER_PDF === 'true';
  }

  isWorkerRunning(): boolean {
    return this.workerTimer !== null;
  }

  startPdfWorker(): void {
    // Post-P12: routine single-PDF generation happens on the client (OPFS + Web Worker).
    // Only run the 30s background worker if explicitly re-enabled for emergency rollback.
    if (!this.isRoutineServerPdfEnabled()) return;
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
