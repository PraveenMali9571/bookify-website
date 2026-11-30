import mongoose from 'mongoose';
import {
  BookingStatus,
  CustomerPriorityGroup,
  IAdminCalendarDaySummary,
  IAdminCustomerBookingSummary,
  IAdminDailyKpiSummary,
  PaymentRecordMode,
  PaymentStatus,
  PickupStatus,
} from '@bookify/shared-types';
import { BookingModel } from './booking.model.js';
import { CustomFieldDefinitionModel } from './customField.model.js';
import { CustomerModel } from '../customers/customer.model.js';
import { counterService } from '../counters/counter.service.js';
import { calculateVolumetricWeight } from '../pricing/pricing.calculator.js';
import { excelService } from './excel.service.js';
import { pdfService } from './pdf.service.js';
import { AuditLogModel } from '../audit/audit.model.js';
import { emitAdminBookingUpdate } from '../notifications/socket.server.js';
import { escapeRegex } from '../../shared/utils/identity.util.js';
import { DatabaseUnavailableError } from '../customers/customer.service.js';

export const RECENT_ACTIVITY_DAYS = 7;
export const MAX_ADMIN_EXPORT_ROWS = 2000;

const PRIORITY_RANK: Record<CustomerPriorityGroup, number> = {
  P1: 1,
  P2: 2,
  P3: 3,
  P4: 4,
  P5: 5,
};

const INACTIVE_BOOKING_STATUSES = new Set<string>(['CANCELLED', 'REJECTED']);
const DISPATCHED_LOCKED_STATUSES = new Set<string>([
  'DISPATCHED',
  'IN_TRANSIT',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
]);

export class ConflictError extends Error {
  statusCode = 409;
  constructor(message: string) {
    super(message);
    this.name = 'ConflictError';
  }
}

export class ForbiddenError extends Error {
  statusCode = 403;
  constructor(message: string) {
    super(message);
    this.name = 'ForbiddenError';
  }
}

function ensureDbConnected(): void {
  if (mongoose.connection.readyState !== 1) {
    throw new DatabaseUnavailableError(
      'Booking operations database is temporarily unavailable. Please try again.'
    );
  }
}

function toPaise(amountInr: number): number {
  return Math.round(amountInr * 100);
}

function fromPaise(paise: number): number {
  return Math.round(paise) / 100;
}

export function getIstCutoffDateKey(daysAgo: number, now: Date = new Date()): string {
  const target = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
  return counterService.getIstDateKey(target);
}

export function formatIstDateTimeParts(dateInput?: Date | string | null): {
  dateKey: string;
  timeStr: string;
} {
  if (!dateInput) return { dateKey: '', timeStr: '' };
  const d = new Date(dateInput);
  if (isNaN(d.getTime())) return { dateKey: '', timeStr: '' };
  const dateKey = counterService.getIstDateKey(d);
  const timeStr = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(d);
  return { dateKey, timeStr };
}

export function computeCustomerPriorityGroup(
  metrics: {
    pendingPickupCount: number;
    todayBookingsCount: number;
    totalBookingsCount: number;
    latestBookingAt?: Date | string | null;
  },
  recentCutoffDateKey: string
): CustomerPriorityGroup {
  if (metrics.pendingPickupCount > 0) return 'P1';
  if (metrics.todayBookingsCount > 0) return 'P2';
  if (metrics.latestBookingAt) {
    const latestKey = counterService.getIstDateKey(new Date(metrics.latestBookingAt));
    if (latestKey >= recentCutoffDateKey) return 'P3';
  }
  if (metrics.totalBookingsCount > 0) return 'P4';
  return 'P5';
}

export function sortCustomerSummariesGlobally(
  items: IAdminCustomerBookingSummary[]
): IAdminCustomerBookingSummary[] {
  return [...items].sort((a, b) => {
    const rankDiff = PRIORITY_RANK[a.priorityGroup] - PRIORITY_RANK[b.priorityGroup];
    if (rankDiff !== 0) return rankDiff;

    if (a.priorityGroup === 'P1') {
      const aDate = a.earliestPendingPickupDate || '9999-99-99';
      const bDate = b.earliestPendingPickupDate || '9999-99-99';
      if (aDate !== bDate) return aDate.localeCompare(bDate);
      if (b.pendingPickupCount !== a.pendingPickupCount) {
        return b.pendingPickupCount - a.pendingPickupCount;
      }
    }

    const aLatest = a.latestBookingAt ? new Date(a.latestBookingAt).getTime() : 0;
    const bLatest = b.latestBookingAt ? new Date(b.latestBookingAt).getTime() : 0;
    if (bLatest !== aLatest) return bLatest - aLatest;

    if (b.todayBookingsCount !== a.todayBookingsCount) {
      return b.todayBookingsCount - a.todayBookingsCount;
    }

    if (b.totalBookingsCount !== a.totalBookingsCount) {
      return b.totalBookingsCount - a.totalBookingsCount;
    }

    const aCreated = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const bCreated = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    if (bCreated !== aCreated) return bCreated - aCreated;

    return a._id.localeCompare(b._id);
  });
}

export function computeDailyKpiSummary(bookings: any[]): IAdminDailyKpiSummary {
  let totalParcels = 0;
  let knownTotalChargesPaise = 0;
  let recordedAmountReceivedPaise = 0;
  let knownOutstandingPaise = 0;
  let pendingPickups = 0;
  let completedPickups = 0;
  let unknownPickups = 0;
  let paidBookings = 0;
  let pendingPaymentBookings = 0;
  let unknownPaymentBookings = 0;
  let missingChargeRecords = 0;
  let cancelledOrRejectedCount = 0;

  for (const b of bookings) {
    if (INACTIVE_BOOKING_STATUSES.has(b.status)) {
      cancelledOrRejectedCount++;
      continue;
    }

    const boxes = Number(b.shipmentBilling?.boxesCount);
    totalParcels += Number.isFinite(boxes) && boxes > 0 ? boxes : 1;

    const pickupStatus = b.pickup?.status;
    if (pickupStatus === 'COMPLETED') {
      completedPickups++;
    } else if (pickupStatus === 'PENDING') {
      if (b.status !== 'DELIVERED') {
        pendingPickups++;
      }
    } else {
      unknownPickups++;
    }

    const hasFinalPrice = typeof b.finalPriceInr === 'number' && Number.isFinite(b.finalPriceInr);
    if (hasFinalPrice) {
      knownTotalChargesPaise += toPaise(b.finalPriceInr);
    } else {
      missingChargeRecords++;
    }

    const paymentStatus = b.payment?.status;
    if (paymentStatus === 'COMPLETED') {
      paidBookings++;
      if (typeof b.payment?.amountInr === 'number' && Number.isFinite(b.payment.amountInr)) {
        recordedAmountReceivedPaise += toPaise(b.payment.amountInr);
      }
    } else if (paymentStatus === 'PENDING') {
      pendingPaymentBookings++;
      if (hasFinalPrice) {
        knownOutstandingPaise += toPaise(b.finalPriceInr);
      }
    } else {
      unknownPaymentBookings++;
    }
  }

  return {
    totalBookings: bookings.length,
    totalParcels,
    knownTotalChargesInr: fromPaise(knownTotalChargesPaise),
    recordedAmountReceivedInr: fromPaise(recordedAmountReceivedPaise),
    knownOutstandingAmountInr: fromPaise(knownOutstandingPaise),
    pendingPickups,
    completedPickups,
    unknownPickups,
    paidBookings,
    pendingPaymentBookings,
    unknownPaymentBookings,
    missingChargeRecords,
    cancelledOrRejectedCount,
  };
}

export function getMonthCalendarBounds(monthKey: string): {
  monthStart: string;
  monthEnd: string;
  gridStart: string;
  gridEnd: string;
} {
  const [yStr, mStr] = monthKey.split('-');
  const year = parseInt(yStr, 10);
  const monthIdx = parseInt(mStr, 10) - 1;
  const firstDay = new Date(Date.UTC(year, monthIdx, 1));
  const lastDay = new Date(Date.UTC(year, monthIdx + 1, 0));

  const pad = (n: number) => String(n).padStart(2, '0');
  const fmt = (d: Date) =>
    `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;

  const startDow = firstDay.getUTCDay(); // 0=Sun..6=Sat
  const gridStartDate = new Date(firstDay.getTime() - startDow * 86400000);

  const endDow = lastDay.getUTCDay();
  const trailingDays = 6 - endDow;
  const gridEndDate = new Date(lastDay.getTime() + trailingDays * 86400000);

  return {
    monthStart: fmt(firstDay),
    monthEnd: fmt(lastDay),
    gridStart: fmt(gridStartDate),
    gridEnd: fmt(gridEndDate),
  };
}

export class AdminBookingService {
  /**
   * Stage 1: Global-priority customer booking dashboard (paginated AFTER global sort)
   */
  async getAdminCustomerSummaries(query: {
    search?: string;
    customerStatus?: string;
    operationalFilter?: string;
    page?: number;
    limit?: number;
  }): Promise<{
    items: IAdminCustomerBookingSummary[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    kpis: {
      totalRegisteredCustomers: number;
      customersWithBookingsToday: number;
      todayTotalBookings: number;
      todayTotalParcels: number;
      customersWithPendingPickups: number;
      totalPendingPickups: number;
      knownOutstandingAmountInr: number;
      recordsRequiringReconciliation: number;
    };
  }> {
    ensureDbConnected();

    const page = Math.max(1, query.page || 1);
    const limit = Math.min(48, Math.max(1, query.limit || 18));
    const istToday = counterService.getIstDateKey();
    const recentCutoff = getIstCutoffDateKey(RECENT_ACTIVITY_DAYS);

    const customerFilter: Record<string, any> = {};
    if (query.customerStatus) {
      customerFilter.status = query.customerStatus;
    }
    if (query.search && query.search.trim()) {
      const safe = escapeRegex(query.search.trim());
      customerFilter.$or = [
        { fullName: { $regex: safe, $options: 'i' } },
        { customerId: { $regex: safe, $options: 'i' } },
        { customerCode: { $regex: safe, $options: 'i' } },
        { loginId: { $regex: safe, $options: 'i' } },
        { mobile: { $regex: safe, $options: 'i' } },
      ];
    }

    const customers = await CustomerModel.find(customerFilter)
      .select('_id customerId customerCode loginId fullName mobile status createdAt')
      .lean();

    const customerObjectIds = customers.map((c) => c._id);

    const aggRows =
      customerObjectIds.length > 0
        ? await BookingModel.aggregate([
            {
              $match: {
                customerId: { $in: customerObjectIds },
              },
            },
            {
              $project: {
                customerId: 1,
                dateKey: 1,
                createdAt: 1,
                status: 1,
                finalPriceInr: 1,
                boxesCount: { $ifNull: ['$shipmentBilling.boxesCount', 1] },
                pickupStatus: '$pickup.status',
                paymentStatus: '$payment.status',
                isInactive: { $in: ['$status', ['CANCELLED', 'REJECTED']] },
              },
            },
            {
              $group: {
                _id: '$customerId',
                totalBookingsCount: { $sum: 1 },
                totalParcelsCount: {
                  $sum: { $cond: ['$isInactive', 0, '$boxesCount'] },
                },
                todayBookingsCount: {
                  $sum: { $cond: [{ $eq: ['$dateKey', istToday] }, 1, 0] },
                },
                todayParcelsCount: {
                  $sum: {
                    $cond: [
                      { $and: [{ $eq: ['$dateKey', istToday] }, { $not: '$isInactive' }] },
                      '$boxesCount',
                      0,
                    ],
                  },
                },
                pendingPickupCount: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $eq: ['$pickupStatus', 'PENDING'] },
                          { $not: '$isInactive' },
                          { $ne: ['$status', 'DELIVERED'] },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
                unknownPickupCount: {
                  $sum: {
                    $cond: [
                      { $and: [{ $eq: [{ $ifNull: ['$pickupStatus', null] }, null] }, { $not: '$isInactive' }] },
                      1,
                      0,
                    ],
                  },
                },
                pendingPaymentCount: {
                  $sum: {
                    $cond: [
                      { $and: [{ $eq: ['$paymentStatus', 'PENDING'] }, { $not: '$isInactive' }] },
                      1,
                      0,
                    ],
                  },
                },
                unknownPaymentCount: {
                  $sum: {
                    $cond: [
                      { $and: [{ $eq: [{ $ifNull: ['$paymentStatus', null] }, null] }, { $not: '$isInactive' }] },
                      1,
                      0,
                    ],
                  },
                },
                knownOutstandingAmountInr: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $eq: ['$paymentStatus', 'PENDING'] },
                          { $not: '$isInactive' },
                          { $isNumber: '$finalPriceInr' },
                        ],
                      },
                      '$finalPriceInr',
                      0,
                    ],
                  },
                },
                missingChargeCount: {
                  $sum: {
                    $cond: [
                      { $and: [{ $not: '$isInactive' }, { $not: { $isNumber: '$finalPriceInr' } }] },
                      1,
                      0,
                    ],
                  },
                },
                latestBookingAt: { $max: '$createdAt' },
                earliestPendingPickupDate: {
                  $min: {
                    $cond: [
                      {
                        $and: [
                          { $eq: ['$pickupStatus', 'PENDING'] },
                          { $not: '$isInactive' },
                          { $ne: ['$status', 'DELIVERED'] },
                        ],
                      },
                      '$dateKey',
                      null,
                    ],
                  },
                },
              },
            },
          ])
        : [];

    const statsMap = new Map<string, any>();
    for (const row of aggRows) {
      statsMap.set(String(row._id), row);
    }

    let summaries: IAdminCustomerBookingSummary[] = customers.map((c: any) => {
      const s = statsMap.get(String(c._id));
      const metrics = {
        todayBookingsCount: s?.todayBookingsCount || 0,
        todayParcelsCount: s?.todayParcelsCount || 0,
        pendingPickupCount: s?.pendingPickupCount || 0,
        unknownPickupCount: s?.unknownPickupCount || 0,
        pendingPaymentCount: s?.pendingPaymentCount || 0,
        unknownPaymentCount: s?.unknownPaymentCount || 0,
        knownOutstandingAmountInr: fromPaise(toPaise(s?.knownOutstandingAmountInr || 0)),
        missingChargeCount: s?.missingChargeCount || 0,
        totalBookingsCount: s?.totalBookingsCount || 0,
        totalParcelsCount: s?.totalParcelsCount || 0,
        latestBookingAt: s?.latestBookingAt ? new Date(s.latestBookingAt).toISOString() : null,
        earliestPendingPickupDate: s?.earliestPendingPickupDate || null,
      };

      return {
        _id: String(c._id),
        customerId: c.customerId,
        customerCode: c.customerCode,
        loginId: c.loginId,
        fullName: c.fullName,
        mobile: c.mobile,
        status: c.status,
        createdAt: c.createdAt ? new Date(c.createdAt).toISOString() : new Date(0).toISOString(),
        priorityGroup: computeCustomerPriorityGroup(metrics, recentCutoff),
        ...metrics,
      };
    });

    // Global dashboard KPIs across all eligible (search/status-matched) customers
    let customersWithBookingsToday = 0;
    let todayTotalBookings = 0;
    let todayTotalParcels = 0;
    let customersWithPendingPickups = 0;
    let totalPendingPickups = 0;
    let knownOutstandingPaise = 0;
    let recordsRequiringReconciliation = 0;

    for (const item of summaries) {
      if (item.todayBookingsCount > 0) customersWithBookingsToday++;
      todayTotalBookings += item.todayBookingsCount;
      todayTotalParcels += item.todayParcelsCount;
      if (item.pendingPickupCount > 0) customersWithPendingPickups++;
      totalPendingPickups += item.pendingPickupCount;
      knownOutstandingPaise += toPaise(item.knownOutstandingAmountInr);
      recordsRequiringReconciliation +=
        item.unknownPaymentCount + item.unknownPickupCount + item.missingChargeCount;
    }

    // Apply operational filter BEFORE global sort & pagination
    const opFilter = query.operationalFilter || 'ALL';
    if (opFilter === 'TODAY') {
      summaries = summaries.filter((s) => s.todayBookingsCount > 0);
    } else if (opFilter === 'PENDING_PICKUP') {
      summaries = summaries.filter((s) => s.pendingPickupCount > 0);
    } else if (opFilter === 'RECENT') {
      summaries = summaries.filter(
        (s) => s.priorityGroup === 'P1' || s.priorityGroup === 'P2' || s.priorityGroup === 'P3'
      );
    } else if (opFilter === 'OUTSTANDING_PAYMENT') {
      summaries = summaries.filter((s) => s.pendingPaymentCount > 0 || s.knownOutstandingAmountInr > 0);
    } else if (opFilter === 'RECONCILIATION_REQUIRED') {
      summaries = summaries.filter(
        (s) => s.unknownPaymentCount > 0 || s.unknownPickupCount > 0 || s.missingChargeCount > 0
      );
    } else if (opFilter === 'NO_BOOKINGS') {
      summaries = summaries.filter((s) => s.totalBookingsCount === 0);
    }

    const sorted = sortCustomerSummariesGlobally(summaries);
    const total = sorted.length;
    const totalPages = Math.ceil(total / limit) || 1;
    const skip = (page - 1) * limit;
    const pagedItems = sorted.slice(skip, skip + limit);

    return {
      items: pagedItems,
      total,
      page,
      limit,
      totalPages,
      kpis: {
        totalRegisteredCustomers: customers.length,
        customersWithBookingsToday,
        todayTotalBookings,
        todayTotalParcels,
        customersWithPendingPickups,
        totalPendingPickups,
        knownOutstandingAmountInr: fromPaise(knownOutstandingPaise),
        recordsRequiringReconciliation,
      },
    };
  }

  /**
   * Stage 2: Customer-specific month calendar summary (bounded visible grid)
   */
  async getCustomerCalendarSummary(
    customerId: string,
    monthKey: string
  ): Promise<{
    customer: any;
    month: string;
    gridStart: string;
    gridEnd: string;
    days: IAdminCalendarDaySummary[];
  }> {
    ensureDbConnected();
    if (!mongoose.Types.ObjectId.isValid(customerId)) {
      throw new Error('Invalid customer ID');
    }

    const customer = await CustomerModel.findById(customerId)
      .select('_id customerId customerCode loginId fullName mobile status createdAt')
      .lean();
    if (!customer) {
      throw new Error('Customer not found');
    }

    const bounds = getMonthCalendarBounds(monthKey);
    const custObjectId = new mongoose.Types.ObjectId(customerId);

    const rows = await BookingModel.aggregate([
      {
        $match: {
          customerId: custObjectId,
          dateKey: { $gte: bounds.gridStart, $lte: bounds.gridEnd },
        },
      },
      {
        $project: {
          dateKey: 1,
          status: 1,
          finalPriceInr: 1,
          boxesCount: { $ifNull: ['$shipmentBilling.boxesCount', 1] },
          pickupStatus: '$pickup.status',
          paymentStatus: '$payment.status',
          paidAmountInr: '$payment.amountInr',
          isInactive: { $in: ['$status', ['CANCELLED', 'REJECTED']] },
        },
      },
      {
        $group: {
          _id: '$dateKey',
          bookingCount: { $sum: 1 },
          parcelCount: { $sum: { $cond: ['$isInactive', 0, '$boxesCount'] } },
          pendingPickupCount: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$pickupStatus', 'PENDING'] },
                    { $not: '$isInactive' },
                    { $ne: ['$status', 'DELIVERED'] },
                  ],
                },
                1,
                0,
              ],
            },
          },
          completedPickupCount: {
            $sum: {
              $cond: [{ $and: [{ $eq: ['$pickupStatus', 'COMPLETED'] }, { $not: '$isInactive' }] }, 1, 0],
            },
          },
          unknownPickupCount: {
            $sum: {
              $cond: [
                { $and: [{ $eq: [{ $ifNull: ['$pickupStatus', null] }, null] }, { $not: '$isInactive' }] },
                1,
                0,
              ],
            },
          },
          pendingPaymentCount: {
            $sum: {
              $cond: [{ $and: [{ $eq: ['$paymentStatus', 'PENDING'] }, { $not: '$isInactive' }] }, 1, 0],
            },
          },
          paidCount: {
            $sum: {
              $cond: [{ $and: [{ $eq: ['$paymentStatus', 'COMPLETED'] }, { $not: '$isInactive' }] }, 1, 0],
            },
          },
          unknownPaymentCount: {
            $sum: {
              $cond: [
                { $and: [{ $eq: [{ $ifNull: ['$paymentStatus', null] }, null] }, { $not: '$isInactive' }] },
                1,
                0,
              ],
            },
          },
          knownTotalChargeInr: {
            $sum: {
              $cond: [{ $and: [{ $not: '$isInactive' }, { $isNumber: '$finalPriceInr' }] }, '$finalPriceInr', 0],
            },
          },
          knownPaidAmountInr: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$paymentStatus', 'COMPLETED'] },
                    { $not: '$isInactive' },
                    { $isNumber: '$paidAmountInr' },
                  ],
                },
                '$paidAmountInr',
                0,
              ],
            },
          },
          knownOutstandingAmountInr: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ['$paymentStatus', 'PENDING'] },
                    { $not: '$isInactive' },
                    { $isNumber: '$finalPriceInr' },
                  ],
                },
                '$finalPriceInr',
                0,
              ],
            },
          },
          missingChargeCount: {
            $sum: {
              $cond: [
                { $and: [{ $not: '$isInactive' }, { $not: { $isNumber: '$finalPriceInr' } }] },
                1,
                0,
              ],
            },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const days: IAdminCalendarDaySummary[] = rows.map((r: any) => ({
      dateKey: r._id,
      bookingCount: r.bookingCount || 0,
      parcelCount: r.parcelCount || 0,
      pendingPickupCount: r.pendingPickupCount || 0,
      completedPickupCount: r.completedPickupCount || 0,
      unknownPickupCount: r.unknownPickupCount || 0,
      pendingPaymentCount: r.pendingPaymentCount || 0,
      paidCount: r.paidCount || 0,
      unknownPaymentCount: r.unknownPaymentCount || 0,
      knownTotalChargeInr: fromPaise(toPaise(r.knownTotalChargeInr || 0)),
      knownPaidAmountInr: fromPaise(toPaise(r.knownPaidAmountInr || 0)),
      knownOutstandingAmountInr: fromPaise(toPaise(r.knownOutstandingAmountInr || 0)),
      missingChargeCount: r.missingChargeCount || 0,
    }));

    return {
      customer,
      month: monthKey,
      gridStart: bounds.gridStart,
      gridEnd: bounds.gridEnd,
      days,
    };
  }

  /**
   * Stage 3: Date-wise booking workspace (complete daily KPIs + paginated records)
   */
  async getCustomerDateBookings(
    customerId: string,
    dateKey: string,
    query: {
      status?: string;
      pickupStatus?: string;
      paymentStatus?: string;
      search?: string;
      page?: number;
      limit?: number;
    } = {}
  ): Promise<{
    customer: any;
    dateKey: string;
    kpis: IAdminDailyKpiSummary;
    items: any[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    ensureDbConnected();
    if (!mongoose.Types.ObjectId.isValid(customerId)) {
      throw new Error('Invalid customer ID');
    }

    const customer = await CustomerModel.findById(customerId)
      .select('_id customerId customerCode loginId fullName mobile status registeredAddress')
      .lean();
    if (!customer) {
      throw new Error('Customer not found');
    }

    const page = Math.max(1, query.page || 1);
    const limit = Math.min(50, Math.max(1, query.limit || 20));
    const skip = (page - 1) * limit;

    // Fetch full date set (lightweight projection for KPIs) so KPIs are NEVER calculated from a single page
    const allDateDocs = await BookingModel.find({ customerId, dateKey })
      .select('status finalPriceInr shipmentBilling.boxesCount pickup.status payment.status payment.amountInr')
      .lean();
    const kpis = computeDailyKpiSummary(allDateDocs);

    const filter: Record<string, any> = { customerId, dateKey };
    if (query.status) filter.status = query.status;

    if (query.pickupStatus === 'UNKNOWN') {
      filter['pickup.status'] = { $exists: false };
    } else if (query.pickupStatus) {
      filter['pickup.status'] = query.pickupStatus;
    }

    if (query.paymentStatus === 'UNKNOWN') {
      filter['payment.status'] = { $exists: false };
    } else if (query.paymentStatus) {
      filter['payment.status'] = query.paymentStatus;
    }

    if (query.search && query.search.trim()) {
      const safe = escapeRegex(query.search.trim());
      filter.$or = [
        { bookingId: { $regex: safe, $options: 'i' } },
        { carrierTrackingNumber: { $regex: safe, $options: 'i' } },
        { 'receiverAddress.contactPerson': { $regex: safe, $options: 'i' } },
        { 'receiverAddress.mobile': { $regex: safe, $options: 'i' } },
        { 'receiverAddress.city': { $regex: safe, $options: 'i' } },
        { 'receiverAddress.pincode': { $regex: safe, $options: 'i' } },
      ];
    }

    const [items, total] = await Promise.all([
      BookingModel.find(filter).sort({ dailySerial: -1, createdAt: -1 }).skip(skip).limit(limit).lean(),
      BookingModel.countDocuments(filter),
    ]);

    return {
      customer,
      dateKey,
      kpis,
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  /**
   * Prefilled Booking Form Update with optimistic concurrency and lifecycle protection
   */
  async updateBookingDetails(
    bookingId: string,
    payload: any,
    adminUser: { id: string; email?: string; role: string },
    reqMeta?: { ip?: string; userAgent?: string }
  ): Promise<any> {
    ensureDbConnected();

    const booking = await BookingModel.findOne({ bookingId });
    if (!booking) throw new Error('Booking not found');

    if (payload.expectedUpdatedAt && booking.updatedAt) {
      const expectedMs = new Date(payload.expectedUpdatedAt).getTime();
      const actualMs = new Date(booking.updatedAt).getTime();
      if (!isNaN(expectedMs) && Math.abs(expectedMs - actualMs) > 1000) {
        throw new ConflictError(
          'This booking was modified by another administrator. Please reload before saving.'
        );
      }
    }

    const isDispatchedLocked = DISPATCHED_LOCKED_STATUSES.has(booking.status);
    if (
      isDispatchedLocked &&
      (payload.pickupAddress || payload.receiverAddress || payload.parcel || payload.shipmentBilling)
    ) {
      throw new ConflictError(
        `Cannot modify addresses, parcel dimensions, or billing mode when booking is ${booking.status}.`
      );
    }

    const prevSnapshot = {
      assignedCarrier: booking.assignedCarrier,
      carrierTrackingNumber: booking.carrierTrackingNumber,
      estimatedPriceInr: booking.estimatedPriceInr,
      finalPriceInr: booking.finalPriceInr,
      internalNotes: booking.internalNotes,
    };

    if (payload.pickupAddress) booking.pickupAddress = payload.pickupAddress;
    if (payload.receiverAddress) booking.receiverAddress = payload.receiverAddress;
    if (payload.parcel) {
      const volWeight = calculateVolumetricWeight(
        payload.parcel.lengthCm,
        payload.parcel.widthCm,
        payload.parcel.heightCm
      );
      const chargeable = Math.max(payload.parcel.actualWeightKg, volWeight);
      booking.parcel = {
        ...booking.parcel,
        ...payload.parcel,
        volumetricWeightKg: volWeight,
        chargeableWeightKg: chargeable,
        hasRestrictedItems: false,
        termsAccepted: true,
      };
    }
    if (payload.shipmentBilling) {
      booking.shipmentBilling = {
        ...booking.shipmentBilling,
        ...payload.shipmentBilling,
      };
    }
    if (payload.handlingInstructions !== undefined) {
      booking.handlingInstructions = payload.handlingInstructions;
    }
    if (payload.customFields !== undefined) {
      booking.customFields = payload.customFields;
    }
    if (payload.assignedCarrier !== undefined) booking.assignedCarrier = payload.assignedCarrier;
    if (payload.carrierTrackingNumber !== undefined) {
      booking.carrierTrackingNumber = payload.carrierTrackingNumber;
    }
    if (payload.internalNotes !== undefined) booking.internalNotes = payload.internalNotes;
    if (payload.estimatedPriceInr !== undefined) booking.estimatedPriceInr = payload.estimatedPriceInr;
    if (payload.finalPriceInr !== undefined) booking.finalPriceInr = payload.finalPriceInr;

    const updated = await booking.save();

    await AuditLogModel.create({
      action: 'UPDATE_BOOKING_DETAILS',
      performedBy: adminUser.id,
      userEmail: adminUser.email,
      targetEntity: 'Booking',
      targetId: booking.bookingId,
      changes: {
        previous: prevSnapshot,
        next: {
          assignedCarrier: updated.assignedCarrier,
          carrierTrackingNumber: updated.carrierTrackingNumber,
          estimatedPriceInr: updated.estimatedPriceInr,
          finalPriceInr: updated.finalPriceInr,
          internalNotes: updated.internalNotes,
        },
      },
      ipAddress: reqMeta?.ip,
      userAgent: reqMeta?.userAgent,
      timestamp: new Date(),
    });

    emitAdminBookingUpdate({
      eventId: `DETAILS_UPDATED:${updated.bookingId}:${Date.now()}`,
      action: 'DETAILS_UPDATED',
      bookingId: updated.bookingId,
      customerId: updated.customerId ? String(updated.customerId) : undefined,
      dateKey: updated.dateKey,
      status: updated.status,
      updatedAt: (updated.updatedAt || new Date()).toISOString(),
    });

    return updated;
  }

  /**
   * Independent Pickup State Mutation & Privileged Correction
   */
  async updateBookingPickup(
    bookingId: string,
    payload: {
      status: PickupStatus;
      completedAt?: string;
      notes?: string;
      correctionReason?: string;
    },
    adminUser: { id: string; email?: string; role: string },
    reqMeta?: { ip?: string; userAgent?: string }
  ): Promise<any> {
    ensureDbConnected();

    const booking = await BookingModel.findOne({ bookingId });
    if (!booking) throw new Error('Booking not found');

    if (INACTIVE_BOOKING_STATUSES.has(booking.status)) {
      throw new ConflictError(`Cannot update pickup for a ${booking.status} booking.`);
    }

    const currentPickup = booking.pickup;
    const isAlreadyCompleted = currentPickup?.status === 'COMPLETED';
    const isCorrection = isAlreadyCompleted && (payload.status !== 'COMPLETED' || Boolean(payload.correctionReason));

    // Idempotent duplicate completion check
    if (isAlreadyCompleted && payload.status === 'COMPLETED' && !payload.correctionReason) {
      return booking;
    }

    if (isCorrection) {
      if (adminUser.role !== 'SUPER_ADMIN') {
        throw new ForbiddenError('Only SUPER_ADMIN may correct a completed pickup.');
      }
      if (!payload.correctionReason || payload.correctionReason.trim().length < 3) {
        throw new Error('A correction reason is required when modifying a completed pickup.');
      }
    }

    const completedDate =
      payload.status === 'COMPLETED'
        ? payload.completedAt
          ? new Date(payload.completedAt)
          : new Date()
        : undefined;
    if (completedDate && isNaN(completedDate.getTime())) {
      throw new Error('Invalid pickup completion timestamp.');
    }

    const actor = adminUser.email || adminUser.id;
    const nextPickup = {
      status: payload.status,
      completedAt: completedDate,
      recordedBy: actor,
      recordedAt: new Date(),
      notes: payload.notes,
      correctionReason: payload.correctionReason,
    };

    // Atomic conditional update to prevent silent concurrent overwrite
    const updateFilter: Record<string, any> = { bookingId };
    if (!isCorrection && !isAlreadyCompleted) {
      updateFilter.$or = [
        { 'pickup.status': { $ne: 'COMPLETED' } },
        { pickup: { $exists: false } },
      ];
    }

    const updated = await BookingModel.findOneAndUpdate(
      updateFilter,
      { $set: { pickup: nextPickup } },
      { new: true }
    );

    if (!updated) {
      throw new ConflictError('Pickup was already updated concurrently. Please refresh.');
    }

    // Durable audit log (throws on failure)
    await AuditLogModel.create({
      action: isCorrection ? 'CORRECT_BOOKING_PICKUP' : 'UPDATE_BOOKING_PICKUP',
      performedBy: adminUser.id,
      userEmail: adminUser.email,
      targetEntity: 'Booking',
      targetId: booking.bookingId,
      changes: {
        previous: currentPickup || { status: 'UNKNOWN' },
        next: nextPickup,
        correctionReason: payload.correctionReason,
      },
      ipAddress: reqMeta?.ip,
      userAgent: reqMeta?.userAgent,
      timestamp: new Date(),
    });

    emitAdminBookingUpdate({
      eventId: `PICKUP_UPDATED:${updated.bookingId}:${Date.now()}`,
      action: 'PICKUP_UPDATED',
      bookingId: updated.bookingId,
      customerId: updated.customerId ? String(updated.customerId) : undefined,
      dateKey: updated.dateKey,
      pickupStatus: updated.pickup?.status,
      updatedAt: (updated.updatedAt || new Date()).toISOString(),
    });

    return updated;
  }

  /**
   * Independent Payment-Recording Mutation & Privileged Correction
   */
  async updateBookingPayment(
    bookingId: string,
    payload: {
      status: PaymentStatus;
      amountInr?: number;
      completedAt?: string;
      reference?: string;
      mode?: PaymentRecordMode;
      notes?: string;
      correctionReason?: string;
    },
    adminUser: { id: string; email?: string; role: string },
    reqMeta?: { ip?: string; userAgent?: string }
  ): Promise<any> {
    ensureDbConnected();

    const booking = await BookingModel.findOne({ bookingId });
    if (!booking) throw new Error('Booking not found');

    if (INACTIVE_BOOKING_STATUSES.has(booking.status)) {
      throw new ConflictError(`Cannot record payment for a ${booking.status} booking.`);
    }

    const currentPayment = booking.payment;
    const isAlreadyCompleted = currentPayment?.status === 'COMPLETED';
    const isCorrection =
      isAlreadyCompleted && (payload.status !== 'COMPLETED' || Boolean(payload.correctionReason));

    if (isAlreadyCompleted && payload.status === 'COMPLETED' && !payload.correctionReason) {
      const sameAmount =
        payload.amountInr === undefined || payload.amountInr === currentPayment?.amountInr;
      const sameRef =
        (payload.reference || '') === (currentPayment?.reference || '');
      if (sameAmount && sameRef) {
        return booking; // Idempotent replay
      }
      throw new ConflictError(
        'Payment is already recorded as COMPLETED. SUPER_ADMIN correction with reason is required.'
      );
    }

    if (isCorrection) {
      if (adminUser.role !== 'SUPER_ADMIN') {
        throw new ForbiddenError('Only SUPER_ADMIN may correct a completed payment.');
      }
      if (!payload.correctionReason || payload.correctionReason.trim().length < 3) {
        throw new Error('A correction reason is required when modifying a completed payment.');
      }
    }

    if (payload.status === 'COMPLETED') {
      if (typeof payload.amountInr !== 'number' || !Number.isFinite(payload.amountInr) || payload.amountInr <= 0) {
        throw new Error('A valid positive payment amount (INR) is required to mark payment COMPLETED.');
      }
      if (
        typeof booking.finalPriceInr === 'number' &&
        Number.isFinite(booking.finalPriceInr) &&
        toPaise(payload.amountInr) !== toPaise(booking.finalPriceInr)
      ) {
        throw new Error(
          `Recorded payment (₹${payload.amountInr}) must match authoritative booking charge (₹${booking.finalPriceInr}). Partial payments are not supported.`
        );
      }
    }

    const completedDate =
      payload.status === 'COMPLETED'
        ? payload.completedAt
          ? new Date(payload.completedAt)
          : new Date()
        : undefined;
    if (completedDate && isNaN(completedDate.getTime())) {
      throw new Error('Invalid payment completion timestamp.');
    }

    const actor = adminUser.email || adminUser.id;
    const nextPayment = {
      status: payload.status,
      amountInr: payload.status === 'COMPLETED' ? payload.amountInr : undefined,
      completedAt: completedDate,
      reference: payload.reference,
      mode: payload.mode,
      recordedBy: actor,
      recordedAt: new Date(),
      notes: payload.notes,
      correctionReason: payload.correctionReason,
    };

    const updateFilter: Record<string, any> = { bookingId };
    if (!isCorrection && !isAlreadyCompleted) {
      updateFilter.$or = [
        { 'payment.status': { $ne: 'COMPLETED' } },
        { payment: { $exists: false } },
      ];
    }

    const setFields: Record<string, any> = { payment: nextPayment };
    if (
      payload.status === 'COMPLETED' &&
      booking.finalPriceInr === undefined &&
      typeof payload.amountInr === 'number'
    ) {
      // Reconcile missing authoritative charge if not previously recorded
      setFields.finalPriceInr = payload.amountInr;
    }

    const updated = await BookingModel.findOneAndUpdate(
      updateFilter,
      { $set: setFields },
      { new: true }
    );

    if (!updated) {
      throw new ConflictError('Payment was already updated concurrently. Please refresh.');
    }

    await AuditLogModel.create({
      action: isCorrection ? 'CORRECT_BOOKING_PAYMENT' : 'RECORD_BOOKING_PAYMENT',
      performedBy: adminUser.id,
      userEmail: adminUser.email,
      targetEntity: 'Booking',
      targetId: booking.bookingId,
      changes: {
        previous: currentPayment || { status: 'UNKNOWN' },
        next: nextPayment,
        correctionReason: payload.correctionReason,
      },
      ipAddress: reqMeta?.ip,
      userAgent: reqMeta?.userAgent,
      timestamp: new Date(),
    });

    emitAdminBookingUpdate({
      eventId: `PAYMENT_UPDATED:${updated.bookingId}:${Date.now()}`,
      action: 'PAYMENT_UPDATED',
      bookingId: updated.bookingId,
      customerId: updated.customerId ? String(updated.customerId) : undefined,
      dateKey: updated.dateKey,
      paymentStatus: updated.payment?.status,
      updatedAt: (updated.updatedAt || new Date()).toISOString(),
    });

    return updated;
  }

  /**
   * Bounded Bulk Booking Operations (per-record validation, partial failure reporting)
   */
  async bulkUpdateBookings(
    payload: {
      bookingIds: string[];
      action: 'STATUS' | 'PICKUP';
      status?: BookingStatus;
      pickupStatus?: PickupStatus;
      completedAt?: string;
      notes?: string;
      assignedCarrier?: string;
    },
    adminUser: { id: string; email?: string; role: string },
    reqMeta?: { ip?: string; userAgent?: string }
  ): Promise<{
    updatedCount: number;
    failedCount: number;
    results: Array<{ bookingId: string; success: boolean; error?: string }>;
  }> {
    ensureDbConnected();

    const uniqueIds = Array.from(new Set(payload.bookingIds));
    const results: Array<{ bookingId: string; success: boolean; error?: string }> = [];
    let updatedCount = 0;
    let failedCount = 0;

    for (const bookingId of uniqueIds) {
      try {
        if (payload.action === 'PICKUP' && payload.pickupStatus) {
          await this.updateBookingPickup(
            bookingId,
            {
              status: payload.pickupStatus,
              completedAt: payload.completedAt,
              notes: payload.notes,
            },
            adminUser,
            reqMeta
          );
          results.push({ bookingId, success: true });
          updatedCount++;
        } else if (payload.action === 'STATUS' && payload.status) {
          const booking = await BookingModel.findOne({ bookingId });
          if (!booking) throw new Error('Booking not found');
          booking.status = payload.status;
          if (payload.assignedCarrier !== undefined) {
            booking.assignedCarrier = payload.assignedCarrier;
          }
          booking.statusHistory.push({
            status: payload.status,
            changedBy: adminUser.email || adminUser.id,
            notes: payload.notes || 'Bulk status update',
            timestamp: new Date(),
          });
          await booking.save();
          await AuditLogModel.create({
            action: 'BULK_UPDATE_BOOKING_STATUS',
            performedBy: adminUser.id,
            userEmail: adminUser.email,
            targetEntity: 'Booking',
            targetId: bookingId,
            changes: { status: payload.status, notes: payload.notes },
            ipAddress: reqMeta?.ip,
            userAgent: reqMeta?.userAgent,
            timestamp: new Date(),
          });
          emitAdminBookingUpdate({
            eventId: `BULK_UPDATED:${bookingId}:${Date.now()}`,
            action: 'BULK_UPDATED',
            bookingId,
            customerId: booking.customerId ? String(booking.customerId) : undefined,
            dateKey: booking.dateKey,
            status: booking.status,
            updatedAt: new Date().toISOString(),
          });
          results.push({ bookingId, success: true });
          updatedCount++;
        }
      } catch (err: any) {
        failedCount++;
        results.push({ bookingId, success: false, error: err?.message || 'Update failed' });
      }
    }

    return { updatedCount, failedCount, results };
  }

  /**
   * Authorized Admin XLSX Export (complete date/customer set, never paginated)
   */
  async exportAdminBookingsExcel(query: {
    customerId?: string;
    dateKey?: string;
  }): Promise<{ buffer: Buffer; fileName: string }> {
    ensureDbConnected();

    const filter: Record<string, any> = {};
    let customerCodeLabel = 'ALL';

    if (query.customerId) {
      if (!mongoose.Types.ObjectId.isValid(query.customerId)) {
        throw new Error('Invalid customer ID');
      }
      filter.customerId = new mongoose.Types.ObjectId(query.customerId);
      const cust = await CustomerModel.findById(query.customerId)
        .select('customerId customerCode')
        .lean();
      if (!cust) throw new Error('Customer not found');
      customerCodeLabel = cust.customerId || cust.customerCode || String(query.customerId);
    }

    const targetDate = query.dateKey || counterService.getIstDateKey();
    if (query.dateKey) {
      filter.dateKey = query.dateKey;
    }

    const totalCount = await BookingModel.countDocuments(filter);
    if (totalCount > MAX_ADMIN_EXPORT_ROWS) {
      throw new Error(
        `Export exceeds ${MAX_ADMIN_EXPORT_ROWS} rows (${totalCount} matched). Narrow the date or customer filter.`
      );
    }

    const [bookings, exportFieldDefs] = await Promise.all([
      BookingModel.find(filter).sort({ dateKey: -1, dailySerial: 1, createdAt: 1 }).lean(),
      CustomFieldDefinitionModel.find({ isActive: true, showInExport: true })
        .sort({ sortOrder: 1, key: 1 })
        .lean(),
    ]);

    const baseHeaders = [
      'Customer ID',
      'Customer Name',
      'Booking ID',
      'Daily Serial',
      'Booking Date (IST)',
      'Booking Time (IST)',
      'Sender Name',
      'Sender Mobile',
      'Pickup Address',
      'Receiver Name',
      'Receiver Mobile',
      'Receiver Address',
      'Receiver City',
      'Receiver State',
      'Receiver PIN',
      'Parcel Type',
      'Contents',
      'Actual Weight (kg)',
      'Volumetric Weight (kg)',
      'Chargeable Weight (kg)',
      'Dimensions (cm)',
      'Boxes',
      'Billing Mode',
      'COD Amount (INR)',
      'Invoice No',
      'E-Way Bill',
      'Carrier',
      'Tracking / AWB',
      'Booking Status',
      'Final Charge (INR)',
      'Pickup Status',
      'Actual Pickup Time (IST)',
      'Payment Status',
      'Recorded Payment (INR)',
      'Payment Time (IST)',
      'Payment Reference',
      'Other Custom Fields',
    ];

    const customHeaders = exportFieldDefs.map((d) => d.exportHeader || d.label);
    const headers = [...baseHeaders, ...customHeaders];

    const rows = bookings.map((b: any) => {
      const created = formatIstDateTimeParts(b.createdAt);
      const pickupDt = formatIstDateTimeParts(b.pickup?.completedAt);
      const paymentDt = formatIstDateTimeParts(b.payment?.completedAt);

      const cfMap = new Map<string, string>();
      for (const cf of b.customFields || []) {
        if (cf?.key) cfMap.set(String(cf.key).toLowerCase(), String(cf.value ?? ''));
      }
      const defKeysLower = new Set(exportFieldDefs.map((d) => d.key.toLowerCase()));
      const unmappedCustom = (b.customFields || [])
        .filter((cf: any) => cf?.key && !defKeysLower.has(String(cf.key).toLowerCase()))
        .map((cf: any) => `${cf.label}: ${cf.value}`)
        .join(' | ');

      const baseRow: (string | number)[] = [
        b.customerCustomId || b.customerCode || 'WALK-IN',
        b.customer?.name || b.pickupAddress?.contactPerson || '',
        b.bookingId || '',
        b.dailySerial ? `#${String(b.dailySerial).padStart(3, '0')}` : '',
        b.dateKey || created.dateKey || '',
        created.timeStr || '',
        b.pickupAddress?.contactPerson || '',
        b.pickupAddress?.mobile || '',
        `${b.pickupAddress?.addressLine1 || ''}, ${b.pickupAddress?.city || ''} - ${b.pickupAddress?.pincode || ''}`,
        b.receiverAddress?.contactPerson || '',
        b.receiverAddress?.mobile || '',
        b.receiverAddress?.addressLine1 || '',
        b.receiverAddress?.city || '',
        b.receiverAddress?.state || '',
        b.receiverAddress?.pincode || '',
        b.parcel?.parcelType || '',
        b.parcel?.contentsDescription || '',
        b.parcel?.actualWeightKg ?? 0,
        b.parcel?.volumetricWeightKg ?? 0,
        b.parcel?.chargeableWeightKg ?? 0,
        `${b.parcel?.lengthCm || 0}x${b.parcel?.widthCm || 0}x${b.parcel?.heightCm || 0}`,
        b.shipmentBilling?.boxesCount ?? 1,
        b.shipmentBilling?.paymentMode || '',
        b.shipmentBilling?.codAmount ?? 0,
        b.shipmentBilling?.invoiceNumber || '',
        b.shipmentBilling?.ewayBillNumber || '',
        b.assignedCarrier || '',
        b.carrierTrackingNumber || '',
        b.status || '',
        typeof b.finalPriceInr === 'number' ? b.finalPriceInr : 'Not Recorded',
        b.pickup?.status || 'UNKNOWN',
        pickupDt.dateKey ? `${pickupDt.dateKey} ${pickupDt.timeStr}` : '',
        b.payment?.status || 'UNKNOWN',
        typeof b.payment?.amountInr === 'number' ? b.payment.amountInr : 'Not Recorded',
        paymentDt.dateKey ? `${paymentDt.dateKey} ${paymentDt.timeStr}` : '',
        b.payment?.reference || '',
        unmappedCustom,
      ];

      const customCells = exportFieldDefs.map((d) => cfMap.get(d.key.toLowerCase()) || '');
      return [...baseRow, ...customCells];
    });

    const safeCustomer = customerCodeLabel.replace(/[^a-zA-Z0-9_-]/g, '_');
    const safeDate = targetDate.replace(/[^0-9-]/g, '');
    const buffer = excelService.generateXlsxBuffer(`Bookings ${safeDate}`, headers, rows);
    return {
      buffer,
      fileName: `Bookify_${safeCustomer}_${safeDate}_Bookings.xlsx`,
    };
  }

  /**
   * Admin Single & Batch PDF Receipts
   */
  async getAdminSingleBookingPdf(bookingId: string): Promise<{ buffer: Buffer; fileName: string }> {
    ensureDbConnected();
    const booking = await BookingModel.findOne({ bookingId }).lean();
    if (!booking) throw new Error('Booking not found');
    const buffer = await pdfService.generateShipmentSlipPdf(booking);
    const safeId = String(booking.bookingId).replace(/[^a-zA-Z0-9_-]/g, '_');
    return { buffer, fileName: `${safeId}.pdf` };
  }

  async getAdminBatchBookingsPdf(
    customerId: string,
    dateKey: string
  ): Promise<{ buffer: Buffer; fileName: string; count: number }> {
    ensureDbConnected();
    if (!mongoose.Types.ObjectId.isValid(customerId)) {
      throw new Error('Invalid customer ID');
    }
    const bookings = await BookingModel.find({ customerId, dateKey })
      .sort({ dailySerial: 1, createdAt: 1 })
      .lean();
    if (bookings.length === 0) {
      throw new Error(`No bookings found for date ${dateKey}`);
    }
    if (bookings.length > 200) {
      throw new Error('Batch PDF limit is 200 slips per request.');
    }
    const buffer = await pdfService.generateBatchShipmentSlipsPdf(bookings);
    const safeDate = dateKey.replace(/[^0-9-]/g, '');
    return {
      buffer,
      fileName: `Bookify_Receipts_${safeDate}.pdf`,
      count: bookings.length,
    };
  }

  /**
   * Custom Field Definitions CRUD (Admin)
   */
  async getCustomFieldDefinitions(activeOnly = false): Promise<any[]> {
    ensureDbConnected();
    const filter = activeOnly ? { isActive: true } : {};
    return CustomFieldDefinitionModel.find(filter).sort({ sortOrder: 1, createdAt: 1 }).lean();
  }

  async createCustomFieldDefinition(
    payload: any,
    adminUser: { id: string; email?: string }
  ): Promise<any> {
    ensureDbConnected();
    const created = await CustomFieldDefinitionModel.create({
      ...payload,
      createdBy: adminUser.email || adminUser.id,
    });
    await AuditLogModel.create({
      action: 'CREATE_CUSTOM_FIELD_DEFINITION',
      performedBy: adminUser.id,
      userEmail: adminUser.email,
      targetEntity: 'CustomFieldDefinition',
      targetId: created.key,
      changes: payload,
      timestamp: new Date(),
    });
    return created;
  }

  async updateCustomFieldDefinition(
    id: string,
    payload: any,
    adminUser: { id: string; email?: string }
  ): Promise<any> {
    ensureDbConnected();
    if (!mongoose.Types.ObjectId.isValid(id)) {
      throw new Error('Invalid custom field definition ID');
    }
    const updated = await CustomFieldDefinitionModel.findByIdAndUpdate(
      id,
      { $set: payload },
      { new: true }
    );
    if (!updated) throw new Error('Custom field definition not found');
    await AuditLogModel.create({
      action: 'UPDATE_CUSTOM_FIELD_DEFINITION',
      performedBy: adminUser.id,
      userEmail: adminUser.email,
      targetEntity: 'CustomFieldDefinition',
      targetId: updated.key,
      changes: payload,
      timestamp: new Date(),
    });
    return updated;
  }
}

export const adminBookingService = new AdminBookingService();
