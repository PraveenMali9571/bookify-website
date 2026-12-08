import mongoose from 'mongoose';
import { BookingModel } from '../bookings/booking.model.js';
import { indiaPostClient, IndiaPostApiError, IndiaPostClient } from '../india-post/india-post.client.js';
import type {
  IndiaPostBulkTrackingProviderResponse,
  IndiaPostTrackingArticleRecord,
} from '../india-post/india-post.types.js';

// Standard India Post / UPU S10 13-char barcode (e.g. RK775227016IN) or 5-30 alphanumeric
const CONSIGNMENT_REGEX = /^[A-Z0-9]{5,30}$/;
const MAX_BULK_ARTICLES = 500;

export interface NormalizedTrackingEvent {
  date: string | null;
  time: string | null;
  office: string | null;
  officeId: string | null;
  event: string;
  remarks: string | null;
  rts: boolean;
}

export interface NormalizedConsignmentTracking {
  articleNumber: string;
  bookedAt: string | null;
  bookedOn: string | null;
  originPincode: string | null;
  destinationPincode: string | null;
  tariff: number | null;
  articleType: string | null;
  deliveryLocation: string | null;
  deliveryConfirmedOn: string | null;
  deliveryStatus: string;
  hasRts: boolean;
  events: NormalizedTrackingEvent[];
}

export interface BulkTrackingResult {
  requestedCount: number;
  validCount: number;
  invalidArticles: string[];
  duplicateCount: number;
  results: NormalizedConsignmentTracking[];
  missingArticles: string[];
}

export function normalizeBulkArticles(rawArticles: string[]): {
  validArticles: string[];
  invalidArticles: string[];
  duplicateCount: number;
} {
  const seen = new Set<string>();
  const validArticles: string[] = [];
  const invalidArticles: string[] = [];
  let duplicateCount = 0;

  for (const raw of rawArticles) {
    const cleaned = String(raw || '').trim().toUpperCase();
    if (!cleaned) continue;

    if (seen.has(cleaned)) {
      duplicateCount++;
      continue;
    }
    seen.add(cleaned);

    if (CONSIGNMENT_REGEX.test(cleaned)) {
      validArticles.push(cleaned);
    } else {
      invalidArticles.push(cleaned);
    }
  }

  if (validArticles.length > MAX_BULK_ARTICLES) {
    throw new IndiaPostApiError(
      'PROVIDER_REJECTED',
      `Maximum ${MAX_BULK_ARTICLES} unique consignment numbers allowed per request (received ${validArticles.length}).`,
      400
    );
  }

  return { validArticles, invalidArticles, duplicateCount };
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function defaultOwnershipCheck(customerId: string, articleNumber: string): Promise<boolean> {
  if (mongoose.connection.readyState !== 1 || !mongoose.Types.ObjectId.isValid(customerId)) {
    return false;
  }
  const match = await BookingModel.exists({
    customerId: new mongoose.Types.ObjectId(customerId),
    carrierTrackingNumber: { $regex: new RegExp(`^${escapeRegex(articleNumber)}$`, 'i') },
  });
  return Boolean(match);
}

export class IndiaPostTrackingService {
  constructor(
    private readonly client: IndiaPostClient = indiaPostClient,
    private readonly verifyCustomerOwnership: (
      customerId: string,
      articleNumber: string
    ) => Promise<boolean> = defaultOwnershipCheck
  ) {}

  private normalizeArticleRecord(
    record: IndiaPostTrackingArticleRecord
  ): NormalizedConsignmentTracking | null {
    const bd = record.booking_details;
    const articleNumber = bd?.article_number?.trim().toUpperCase();
    if (!articleNumber) return null;

    const rawEvents = Array.isArray(record.tracking_details) ? record.tracking_details : [];
    const events: NormalizedTrackingEvent[] = rawEvents
      .map((ev) => ({
        date: ev.date ?? null,
        time: ev.time ?? null,
        office: ev.office ?? null,
        officeId: ev.officeid ?? null,
        event: ev.event || 'Status Update',
        remarks: ev.remarks ?? null,
        rts: Boolean(ev.rts),
      }))
      .sort((a, b) => {
        const ta = a.date ? Date.parse(a.date) : 0;
        const tb = b.date ? Date.parse(b.date) : 0;
        return tb - ta; // Latest event first
      });

    const delStatus = record.del_status?.del_status?.trim() || 'Unknown';
    const hasRts = events.some((e) => e.rts);

    return {
      articleNumber,
      bookedAt: bd?.booked_at ?? null,
      bookedOn: bd?.booked_on ?? null,
      originPincode: bd?.origin_pincode ?? null,
      destinationPincode: bd?.destination_pincode ?? null,
      tariff: typeof bd?.tariff === 'number' ? bd.tariff : null,
      articleType: bd?.article_type ?? null,
      deliveryLocation: bd?.delivery_location ?? null,
      deliveryConfirmedOn: bd?.delivery_confirmed_on ?? null,
      deliveryStatus: delStatus,
      hasRts,
      events,
    };
  }

  async trackSingle(rawArticleNumber: string): Promise<NormalizedConsignmentTracking> {
    const cleaned = String(rawArticleNumber || '').trim().toUpperCase();
    if (!CONSIGNMENT_REGEX.test(cleaned)) {
      throw new IndiaPostApiError(
        'PROVIDER_REJECTED',
        'Invalid consignment number format. Use 5–30 alphanumeric characters (e.g., RK775227016IN).',
        400
      );
    }

    const bulkResult = await this.trackBulk([cleaned]);
    const matched = bulkResult.results.find((r) => r.articleNumber === cleaned);
    if (!matched) {
      throw new IndiaPostApiError(
        'PROVIDER_REJECTED',
        `No tracking details found for consignment ${cleaned}.`,
        404
      );
    }
    return matched;
  }

  async trackForCustomer(
    customerId: string,
    rawArticleNumber: string
  ): Promise<NormalizedConsignmentTracking> {
    const cleaned = String(rawArticleNumber || '').trim().toUpperCase();
    if (!CONSIGNMENT_REGEX.test(cleaned)) {
      throw new IndiaPostApiError(
        'PROVIDER_REJECTED',
        'Invalid consignment number format.',
        400
      );
    }

    const isOwner = await this.verifyCustomerOwnership(customerId, cleaned);
    if (!isOwner) {
      throw new IndiaPostApiError(
        'PROVIDER_REJECTED',
        'Access denied: consignment number is not linked to your Bookify account.',
        403
      );
    }

    return this.trackSingle(cleaned);
  }

  async trackBulk(rawArticles: string[]): Promise<BulkTrackingResult> {
    const { validArticles, invalidArticles, duplicateCount } = normalizeBulkArticles(rawArticles);

    if (validArticles.length === 0) {
      throw new IndiaPostApiError(
        'PROVIDER_REJECTED',
        'No valid consignment numbers provided.',
        400
      );
    }

    const providerResponse = await this.client.request<IndiaPostBulkTrackingProviderResponse>(
      '/v1/tracking/bulk',
      {
        method: 'POST',
        body: { bulk: validArticles },
      }
    );

    if (!providerResponse.success) {
      throw new IndiaPostApiError(
        'PROVIDER_REJECTED',
        providerResponse.message || 'India Post tracking request failed.',
        400
      );
    }

    const records = Array.isArray(providerResponse.data) ? providerResponse.data : [];
    const byArticle = new Map<string, NormalizedConsignmentTracking>();

    for (const rec of records) {
      const normalized = this.normalizeArticleRecord(rec);
      if (normalized) {
        byArticle.set(normalized.articleNumber, normalized);
      }
    }

    const results: NormalizedConsignmentTracking[] = [];
    const missingArticles: string[] = [];

    for (const article of validArticles) {
      const match = byArticle.get(article);
      if (match) {
        results.push(match);
      } else {
        missingArticles.push(article);
      }
    }

    return {
      requestedCount: rawArticles.length,
      validCount: validArticles.length,
      invalidArticles,
      duplicateCount,
      results,
      missingArticles,
    };
  }
}

export const indiaPostTrackingService = new IndiaPostTrackingService();
