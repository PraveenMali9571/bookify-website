import mongoose from 'mongoose';
import { BookingModel, BookingDocument } from './booking.model.js';
import { BookingStatus, IBooking } from '@bookify/shared-types';
import { generateBookingId } from '../../shared/utils/bookingId.util.js';
import {
  buildCustomerCode,
  buildCustomerLoginId,
  buildUnifiedParcelId,
  escapeRegex,
  normalizeCustomerFirstName,
} from '../../shared/utils/identity.util.js';
import { CustomerModel } from '../customers/customer.model.js';
import { calculateVolumetricWeight } from '../pricing/pricing.calculator.js';
import { sheetsService } from '../sheets/sheets.service.js';
import { counterService } from '../counters/counter.service.js';
import { excelService } from './excel.service.js';
import { pdfService, PDF_LAYOUT_VERSION } from './pdf.service.js';
import { localStorageService } from '../storage/localStorage.service.js';
import { notificationService } from '../notifications/notification.service.js';
import { emitAdminBookingUpdate } from '../notifications/socket.server.js';

// In-memory fallback for local development when MongoDB is offline
const memoryBookings: any[] = [];
const excelSyncQueues = new Map<string, Promise<void>>();

export class BookingService {
  async createBooking(data: any): Promise<any> {
    const bookingId = generateBookingId();

    const volWeight = calculateVolumetricWeight(
      data.parcel.lengthCm,
      data.parcel.widthCm,
      data.parcel.heightCm
    );
    const chargeable = Math.max(data.parcel.actualWeightKg, volWeight);

    const bookingPayload = {
      ...data,
      bookingId,
      parcel: {
        ...data.parcel,
        volumetricWeightKg: volWeight,
        chargeableWeightKg: chargeable,
      },
      status: 'PENDING_REVIEW' as BookingStatus,
      statusHistory: [
        {
          status: 'PENDING_REVIEW' as BookingStatus,
          notes: 'Booking request registered online. Pending administrative review.',
          timestamp: new Date(),
        },
      ],
      syncedToGoogleSheets: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const isDbConnected = mongoose.connection.readyState === 1;

    let saved: any;
    if (isDbConnected) {
      const booking = new BookingModel(bookingPayload);
      saved = await booking.save();

      notificationService
        .createNotification({
          recipientRole: 'ADMIN',
          type: 'BOOKING_CREATED',
          title: 'New Parcel Booking',
          message: `Booking ${saved.bookingId} submitted by ${saved.customer.name}.`,
          relatedEntity: 'Booking',
          relatedId: saved.bookingId,
          eventKey: `BOOKING_CREATED:${saved.bookingId}`,
        })
        .catch(() => {});
    } else {
      console.log(`[Bookify Booking] MongoDB offline. Saved booking ${bookingId} to in-memory store.`);
      saved = { ...bookingPayload, _id: `mem-${Date.now()}` };
      memoryBookings.unshift(saved);
    }

    // Trigger asynchronous Google Sheets sync job without blocking the HTTP response
    setImmediate(async () => {
      try {
        await sheetsService.queueSyncJob({
          entityType: 'BOOKING',
          entityId: saved.bookingId,
          targetTab: 'Bookings',
          payload: {
            bookingId: saved.bookingId,
            date: new Date().toLocaleDateString('en-IN'),
            customerName: saved.customer.name,
            customerMobile: saved.customer.mobile,
            pickupCity: saved.pickupAddress.city,
            pickupPincode: saved.pickupAddress.pincode,
            receiverCity: saved.receiverAddress.city,
            receiverPincode: saved.receiverAddress.pincode,
            weightKg: saved.parcel.actualWeightKg,
            status: saved.status,
          },
        });
      } catch (err) {
        console.error('[Bookify Booking] Google Sheets sync trigger failed:', err);
      }
    });

    return saved;
  }

  async getBookings(query: {
    status?: BookingStatus;
    search?: string;
    customerId?: string;
    dateKey?: string;
    unlinkedOnly?: boolean;
    page?: number;
    limit?: number;
  }): Promise<{ items: any[]; total: number; page: number; totalPages: number }> {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(50, query.limit || 20);
    const skip = (page - 1) * limit;

    const isDbConnected = mongoose.connection.readyState === 1;

    if (!isDbConnected) {
      let filtered = [...memoryBookings];
      if (query.status) {
        filtered = filtered.filter((b) => b.status === query.status);
      }
      if (query.customerId) {
        filtered = filtered.filter((b) => String(b.customerId || '') === query.customerId);
      }
      if (query.dateKey) {
        filtered = filtered.filter((b) => b.dateKey === query.dateKey);
      }
      if (query.unlinkedOnly) {
        filtered = filtered.filter((b) => !b.customerId);
      }
      if (query.search) {
        const s = query.search.toLowerCase();
        filtered = filtered.filter(
          (b) =>
            b.bookingId?.toLowerCase().includes(s) ||
            b.customer?.name?.toLowerCase().includes(s) ||
            b.customer?.mobile?.includes(s)
        );
      }
      return {
        items: filtered.slice(skip, skip + limit),
        total: filtered.length,
        page,
        totalPages: Math.ceil(filtered.length / limit) || 1,
      };
    }

    const filter: Record<string, any> = {};
    if (query.status) {
      filter.status = query.status;
    }
    if (query.customerId) {
      if (!mongoose.Types.ObjectId.isValid(query.customerId)) {
        return { items: [], total: 0, page, totalPages: 1 };
      }
      filter.customerId = new mongoose.Types.ObjectId(query.customerId);
    }
    if (query.dateKey) {
      filter.dateKey = query.dateKey;
    }
    if (query.unlinkedOnly) {
      filter.$or = [{ customerId: { $exists: false } }, { customerId: null }];
    }
    if (query.search) {
      const safeSearch = escapeRegex(query.search.trim());
      const searchOr = [
        { bookingId: { $regex: safeSearch, $options: 'i' } },
        { customerCode: { $regex: safeSearch, $options: 'i' } },
        { 'customer.name': { $regex: safeSearch, $options: 'i' } },
        { 'customer.mobile': { $regex: safeSearch, $options: 'i' } },
        { 'receiverAddress.contactPerson': { $regex: safeSearch, $options: 'i' } },
        { carrierTrackingNumber: { $regex: safeSearch, $options: 'i' } },
      ];
      if (filter.$or) {
        filter.$and = [{ $or: filter.$or }, { $or: searchOr }];
        delete filter.$or;
      } else {
        filter.$or = searchOr;
      }
    }

    const [items, total] = await Promise.all([
      BookingModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      BookingModel.countDocuments(filter),
    ]);

    return {
      items,
      total,
      page,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  async getBookingByBookingId(bookingId: string): Promise<any | null> {
    const isDbConnected = mongoose.connection.readyState === 1;
    if (!isDbConnected) {
      return memoryBookings.find((b) => b.bookingId === bookingId) || null;
    }
    return BookingModel.findOne({ bookingId });
  }

  async updateBookingStatus(
    bookingId: string,
    newStatus: BookingStatus,
    adminEmail?: string,
    notes?: string,
    assignedCarrier?: string,
    carrierTrackingNumber?: string,
    finalPriceInr?: number
  ): Promise<any | null> {
    const isDbConnected = mongoose.connection.readyState === 1;

    if (!isDbConnected) {
      const idx = memoryBookings.findIndex((b) => b.bookingId === bookingId);
      if (idx === -1) return null;

      const booking = memoryBookings[idx];
      booking.status = newStatus;
      if (assignedCarrier !== undefined) booking.assignedCarrier = assignedCarrier;
      if (carrierTrackingNumber !== undefined) booking.carrierTrackingNumber = carrierTrackingNumber;
      if (typeof finalPriceInr === 'number' && Number.isFinite(finalPriceInr)) {
        booking.finalPriceInr = finalPriceInr;
      }
      booking.statusHistory.push({
        status: newStatus,
        changedBy: adminEmail || 'Admin',
        notes,
        timestamp: new Date(),
      });
      booking.updatedAt = new Date();
      memoryBookings[idx] = booking;
      return booking;
    }

    const booking = await BookingModel.findOne({ bookingId });
    if (!booking) return null;

    if (booking.status !== newStatus) {
      const allowedNext: Record<BookingStatus, BookingStatus[]> = {
        PENDING_REVIEW: ['APPROVED', 'PROCESSING', 'REJECTED', 'CANCELLED'],
        APPROVED: ['PROCESSING', 'DISPATCHED', 'REJECTED', 'CANCELLED'],
        PROCESSING: ['DISPATCHED', 'IN_TRANSIT', 'CANCELLED'],
        DISPATCHED: ['IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'],
        IN_TRANSIT: ['OUT_FOR_DELIVERY', 'DELIVERED'],
        OUT_FOR_DELIVERY: ['DELIVERED'],
        DELIVERED: [],
        REJECTED: [],
        CANCELLED: [],
      };
      const allowed = allowedNext[booking.status] || [];
      if (!allowed.includes(newStatus)) {
        throw new Error(`Invalid status transition from ${booking.status} to ${newStatus}`);
      }
    }

    booking.status = newStatus;
    if (assignedCarrier !== undefined) booking.assignedCarrier = assignedCarrier;
    if (carrierTrackingNumber !== undefined) booking.carrierTrackingNumber = carrierTrackingNumber;
    if (typeof finalPriceInr === 'number' && Number.isFinite(finalPriceInr)) {
      booking.finalPriceInr = finalPriceInr;
    }

    booking.statusHistory.push({
      status: newStatus,
      changedBy: adminEmail || 'Admin',
      notes,
      timestamp: new Date(),
    });

    const updated = await booking.save();

    emitAdminBookingUpdate({
      eventId: `STATUS_UPDATED:${updated.bookingId}:${Date.now()}`,
      action: 'STATUS_UPDATED',
      bookingId: updated.bookingId,
      customerId: updated.customerId ? String(updated.customerId) : undefined,
      dateKey: updated.dateKey,
      status: updated.status,
      updatedAt: (updated.updatedAt || new Date()).toISOString(),
    });

    if (updated.customerId && updated.dateKey) {
      updated.pdfStatus = 'PENDING';
      await BookingModel.findByIdAndUpdate(updated._id, { pdfStatus: 'PENDING' });
      setImmediate(() => {
        if (process.env.ENABLE_ROUTINE_SERVER_PDF === 'true') {
          void pdfService.processBookingPdf(updated);
        }
        void this.syncCustomerDailyExcel(String(updated.customerId), updated.dateKey!);
      });
    }

    // Trigger sheet update
    setImmediate(async () => {
      try {
        await sheetsService.queueSyncJob({
          entityType: 'BOOKING',
          entityId: updated.bookingId,
          targetTab: 'Bookings',
          payload: {
            bookingId: updated.bookingId,
            status: newStatus,
            carrier: assignedCarrier,
            tracking: carrierTrackingNumber,
            updatedAt: new Date().toISOString(),
          },
        });
      } catch (err) {
        console.error('[Bookify Booking] Google Sheets status update failed:', err);
      }
    });

    return updated;
  }

  // ==========================================
  // CUSTOMER PORTAL METHODS
  // ==========================================

  /**
   * Customer-only Parcel Booking
   * Concurrency-safe, Idempotent, and assigns sequential Daily Serial Number (001, 002...)
   */
  async createCustomerBooking(
    customer: { id: string; customerId: string; customerCode?: string; mobile: string; email?: string; fullName: string },
    data: any
  ): Promise<any> {
    const isDbConnected = mongoose.connection.readyState === 1;
    const dateKey = counterService.getIstDateKey();

    // Resolve permanent customerCode & business profile snapshot
    let resolvedCustomerCode = customer.customerCode?.trim().toUpperCase() || '';
    let custDoc: any = null;
    if (isDbConnected && mongoose.Types.ObjectId.isValid(customer.id)) {
      custDoc = await CustomerModel.findById(customer.id);
      if (custDoc && !resolvedCustomerCode) {
        if (custDoc.customerCode) {
          resolvedCustomerCode = custDoc.customerCode;
        } else {
          const normFirst = normalizeCustomerFirstName(custDoc.fullName) || 'CUS';
          const seq = await counterService.allocateNameSequence(normFirst);
          resolvedCustomerCode = buildCustomerCode(normFirst, seq);
          custDoc.customerCode = resolvedCustomerCode;
          custDoc.normalizedFirstName = normFirst;
          if (!custDoc.loginId && custDoc.customerId) {
            custDoc.loginId = buildCustomerLoginId(resolvedCustomerCode, custDoc.customerId);
          }
          custDoc.identityVersion = custDoc.identityVersion || 1;
          await custDoc.save();
        }
      }
    }
    if (!resolvedCustomerCode) {
      resolvedCustomerCode = normalizeCustomerFirstName(customer.fullName) || 'CUS';
    }

    // 1. Idempotency Check: prevent duplicate submission on network retries
    if (data.idempotencyKey) {
      if (isDbConnected) {
        const existing = await BookingModel.findOne({
          customerId: customer.id,
          idempotencyKey: data.idempotencyKey,
        });
        if (existing) {
          return { ...existing.toObject(), idempotentReplay: true };
        }
      } else {
        const existing = memoryBookings.find(
          (b) => b.customerId === customer.id && b.idempotencyKey === data.idempotencyKey
        );
        if (existing) {
          return { ...existing, idempotentReplay: true };
        }
      }
    }

    // 2. Compute volumetric & chargeable weight
    const volWeight = calculateVolumetricWeight(
      data.shipment.lengthCm,
      data.shipment.widthCm,
      data.shipment.heightCm
    );
    const chargeable = Math.max(data.shipment.actualWeightKg, volWeight);

    // 3. Concurrency-safe Daily Serial Number allocation (001, 002...)
    const dailySerial = await counterService.allocateDailySerial(customer.id, dateKey);

    // 4. Unified Parcel / Bag ID: <CUSTOMER_CODE>-<DDMMYY>-<DAILY_SERIAL>
    const bookingId = buildUnifiedParcelId(resolvedCustomerCode, dateKey, dailySerial);

    const resolvedBusinessName =
      data.senderBusiness?.businessName !== undefined
        ? data.senderBusiness.businessName?.trim() || undefined
        : custDoc?.businessName || undefined;
    const resolvedBusinessLogoUrl =
      data.senderBusiness?.businessLogoUrl !== undefined
        ? data.senderBusiness.businessLogoUrl?.trim() || undefined
        : custDoc?.businessLogoUrl || undefined;

    const bookingPayload = {
      bookingId,
      bookingIdFormatVersion: 'UNIFIED_V1' as const,
      customerId: isDbConnected ? new mongoose.Types.ObjectId(customer.id) : customer.id,
      customerCustomId: customer.customerId,
      customerCode: resolvedCustomerCode,
      dailySerial,
      dateKey,
      idempotencyKey: data.idempotencyKey || undefined,
      senderBusiness:
        resolvedBusinessName || resolvedBusinessLogoUrl
          ? {
              businessName: resolvedBusinessName,
              businessLogoUrl: resolvedBusinessLogoUrl,
            }
          : undefined,
      customer: {
        name: data.sender.name,
        mobile: data.sender.mobile,
        email: customer.email || custDoc?.email || undefined,
        customerType: 'BUSINESS',
      },
      pickupAddress: {
        contactPerson: data.sender.name,
        mobile: data.sender.mobile,
        alternateMobile: data.sender.alternateMobile || undefined,
        addressLine1: data.sender.addressLine1,
        addressLine2: data.sender.addressLine2 || undefined,
        landmark: data.sender.landmark || undefined,
        city: data.sender.city,
        state: data.sender.state,
        pincode: data.sender.pincode,
      },
      receiverAddress: {
        contactPerson: data.recipient.name,
        mobile: data.recipient.mobile,
        alternateMobile: data.recipient.alternateMobile || undefined,
        addressLine1: data.recipient.addressLine1,
        addressLine2: data.recipient.addressLine2 || undefined,
        landmark: data.recipient.landmark || undefined,
        city: data.recipient.city,
        state: data.recipient.state,
        pincode: data.recipient.pincode,
        preferredTimeSlot: data.recipient.deliveryInstructions || undefined,
      },
      parcel: {
        parcelType: data.shipment.parcelType,
        contentsDescription: data.shipment.contentsDescription,
        actualWeightKg: data.shipment.actualWeightKg,
        lengthCm: data.shipment.lengthCm,
        widthCm: data.shipment.widthCm,
        heightCm: data.shipment.heightCm,
        volumetricWeightKg: volWeight,
        chargeableWeightKg: chargeable,
        declaredValueInr: data.shipment.declaredValue,
        hasRestrictedItems: false,
        termsAccepted: true,
      },
      shipmentBilling: {
        paymentMode: data.billing.paymentMode,
        codAmount: data.billing.codAmount || 0,
        invoiceNumber: data.billing.invoiceNumber || undefined,
        ewayBillNumber: data.billing.ewayBillNumber || undefined,
        boxesCount: data.shipment.boxesCount || 1,
        declaredValue: data.shipment.declaredValue || 0,
      },
      handlingInstructions: data.handlingInstructions || [],
      customFields: data.customFields || [],
      pickup: { status: 'PENDING' as const },
      payment: { status: 'PENDING' as const },
      status: 'PENDING_REVIEW' as BookingStatus,
      statusHistory: [
        {
          status: 'PENDING_REVIEW' as BookingStatus,
          notes: `Booked by customer ${customer.customerId} (${customer.fullName})`,
          timestamp: new Date(),
        },
      ],
      syncedToGoogleSheets: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    let saved: any;
    if (isDbConnected) {
      const doc = new BookingModel(bookingPayload);
      saved = await doc.save();
    } else {
      saved = { ...bookingPayload, _id: `cust-bk-mem-${Date.now()}` };
      memoryBookings.unshift(saved);
    }

    if (isDbConnected) {
      notificationService
        .createNotification({
          recipientRole: 'ADMIN',
          type: 'BOOKING_CREATED',
          title: 'New Parcel Booked',
          message: `Parcel / Bag ID ${bookingId} registered by ${customer.fullName}.`,
          relatedEntity: 'Booking',
          relatedId: bookingId,
          eventKey: `BOOKING_CREATED:${bookingId}`,
        })
        .catch(() => {});

      emitAdminBookingUpdate({
        eventId: `BOOKING_CREATED:${bookingId}:${Date.now()}`,
        action: 'CREATED',
        bookingId,
        customerId: customer.id,
        dateKey,
        status: saved.status,
        pickupStatus: 'PENDING',
        paymentStatus: 'PENDING',
        updatedAt: new Date().toISOString(),
      });
    }

    // Trigger durable async Excel persistence, Google Sheets sync, and optional routine server PDF (disabled by default post-P12)
    // Skip detached background timers when running mocked unit tests without a real MongoDB socket
    if (!isDbConnected || Boolean(mongoose.connection.db)) {
      setImmediate(() => {
        if (process.env.ENABLE_ROUTINE_SERVER_PDF === 'true') {
          void pdfService.processBookingPdf(saved).catch(() => {});
        }
        void this.syncCustomerDailyExcel(customer.id, dateKey).catch(() => {});
        void sheetsService
          .queueSyncJob({
            entityType: 'BOOKING',
            entityId: saved.bookingId,
            targetTab: 'Bookings',
            payload: {
              bookingId: saved.bookingId,
              date: dateKey,
              customerName: saved.pickupAddress?.contactPerson || saved.customer?.name,
              customerMobile: saved.pickupAddress?.mobile || saved.customer?.mobile,
              pickupCity: saved.pickupAddress?.city,
              pickupPincode: saved.pickupAddress?.pincode,
              receiverCity: saved.receiverAddress?.city,
              receiverPincode: saved.receiverAddress?.pincode,
              weightKg: saved.parcel?.actualWeightKg,
              status: saved.status,
              customFields: (saved.customFields || []).map((f: any) => `${f.label}: ${f.value}`).join(' | '),
            },
          })
          .catch(() => {});
      });
    }

    return saved;
  }

  /**
   * Get Customer's Paginated Booking History
   */
  async getCustomerBookings(
    customerId: string,
    query: { status?: string; search?: string; page?: number; limit?: number } = {}
  ): Promise<{ items: any[]; total: number; page: number; totalPages: number }> {
    const isDbConnected = mongoose.connection.readyState === 1;
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(50, query.limit || 20);
    const skip = (page - 1) * limit;

    if (!isDbConnected) {
      let filtered = memoryBookings.filter(
        (b) => String(b.customerId) === customerId
      );
      if (query.status) {
        filtered = filtered.filter((b) => b.status === query.status);
      }
      if (query.search) {
        const s = query.search.toLowerCase();
        filtered = filtered.filter(
          (b) =>
            b.bookingId?.toLowerCase().includes(s) ||
            b.receiverAddress?.contactPerson?.toLowerCase().includes(s) ||
            b.receiverAddress?.city?.toLowerCase().includes(s)
        );
      }
      return {
        items: filtered.slice(skip, skip + limit),
        total: filtered.length,
        page,
        totalPages: Math.ceil(filtered.length / limit) || 1,
      };
    }

    const filter: Record<string, any> = { customerId };
    if (query.status) {
      filter.status = query.status;
    }
    if (query.search) {
      const safeSearch = escapeRegex(query.search.trim());
      filter.$or = [
        { bookingId: { $regex: safeSearch, $options: 'i' } },
        { customerCode: { $regex: safeSearch, $options: 'i' } },
        { 'receiverAddress.contactPerson': { $regex: safeSearch, $options: 'i' } },
        { 'receiverAddress.city': { $regex: safeSearch, $options: 'i' } },
        { 'receiverAddress.pincode': { $regex: safeSearch, $options: 'i' } },
      ];
    }

    const [items, total] = await Promise.all([
      BookingModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      BookingModel.countDocuments(filter),
    ]);

    return {
      items,
      total,
      page,
      totalPages: Math.ceil(total / limit) || 1,
    };
  }

  /**
   * Get Customer's Today's Bookings (Daily Register)
   * strictly bounded by IST DateKey (00:00:00 - 23:59:59 IST)
   */
  async getCustomerTodayBookings(customerId: string, customDateKey?: string): Promise<{ items: any[]; total: number; dateKey: string }> {
    const isDbConnected = mongoose.connection.readyState === 1;
    const dateKey = customDateKey || counterService.getIstDateKey();

    if (!isDbConnected) {
      const items = memoryBookings
        .filter((b) => String(b.customerId) === customerId && b.dateKey === dateKey)
        .sort((a, b) => (a.dailySerial || 0) - (b.dailySerial || 0));
      return { items, total: items.length, dateKey };
    }

    const items = await BookingModel.find({ customerId, dateKey }).sort({ dailySerial: 1 });
    return { items, total: items.length, dateKey };
  }

  /**
   * Get Single Booking with Strict IDOR Isolation
   */
  async getCustomerBookingById(customerId: string, idOrBookingId: string): Promise<any | null> {
    const isDbConnected = mongoose.connection.readyState === 1;

    if (!isDbConnected) {
      return (
        memoryBookings.find(
          (b) =>
            String(b.customerId) === customerId &&
            (b._id === idOrBookingId || b.bookingId === idOrBookingId)
        ) || null
      );
    }

    const filter: Record<string, any> = { customerId };
    if (mongoose.Types.ObjectId.isValid(idOrBookingId)) {
      filter._id = idOrBookingId;
    } else {
      filter.bookingId = idOrBookingId;
    }

    return BookingModel.findOne(filter);
  }

  /**
   * Generate Today's Data Excel (.xlsx) file
   */
  async exportCustomerBookingsExcel(customerId: string, dateKey?: string): Promise<{ buffer: Buffer; fileName: string }> {
    const targetDate = dateKey || counterService.getIstDateKey();
    const { items } = await this.getCustomerTodayBookings(customerId, targetDate);

    const headers = [
      'Parcel / Bag ID',
      'Booking Date (IST)',
      'Sender Name',
      'Sender Mobile',
      'Sender Address',
      'Recipient Name',
      'Recipient Mobile',
      'Recipient Address',
      'Recipient City',
      'Recipient State',
      'Recipient PIN',
      'Contents',
      'Actual Weight (kg)',
      'Volumetric Weight (kg)',
      'Chargeable Weight (kg)',
      'Dimensions (L x W x H cm)',
      'No. of Boxes',
      'Declared Value (₹)',
      'Payment Mode',
      'COD Amount (₹)',
      'Invoice No',
      'E-Way Bill No',
      'AWB / Tracking No',
      'Handling Instructions',
      'Status',
      'Custom Fields',
    ];

    const rows = items.map((b) => {
      const dims = `${b.parcel?.lengthCm || 0} x ${b.parcel?.widthCm || 0} x ${b.parcel?.heightCm || 0}`;
      const handling = (b.handlingInstructions || []).join(', ');
      const custom = (b.customFields || []).map((f: any) => `${f.label}: ${f.value}`).join(' | ');

      return [
        b.bookingId || '',
        b.dateKey || targetDate,
        b.pickupAddress?.contactPerson || '',
        b.pickupAddress?.mobile || '',
        `${b.pickupAddress?.addressLine1 || ''}, ${b.pickupAddress?.city || ''} - ${b.pickupAddress?.pincode || ''}`,
        b.receiverAddress?.contactPerson || '',
        b.receiverAddress?.mobile || '',
        b.receiverAddress?.addressLine1 || '',
        b.receiverAddress?.city || '',
        b.receiverAddress?.state || '',
        b.receiverAddress?.pincode || '',
        b.parcel?.contentsDescription || '',
        b.parcel?.actualWeightKg || 0,
        b.parcel?.volumetricWeightKg || 0,
        b.parcel?.chargeableWeightKg || 0,
        dims,
        b.shipmentBilling?.boxesCount || 1,
        b.shipmentBilling?.declaredValue || b.parcel?.declaredValueInr || 0,
        b.shipmentBilling?.paymentMode || 'PREPAID',
        b.shipmentBilling?.codAmount || 0,
        b.shipmentBilling?.invoiceNumber || '',
        b.shipmentBilling?.ewayBillNumber || '',
        b.carrierTrackingNumber || 'Pending / Unassigned',
        handling,
        b.status || 'PENDING_REVIEW',
        custom,
      ];
    });

    const buffer = excelService.generateXlsxBuffer(`Register ${targetDate}`, headers, rows);
    const fileName = `Bookify_Daily_Register_${targetDate}.xlsx`;

    return { buffer, fileName };
  }

  /**
   * Concurrency-safe per-(customerId, dateKey) persistent Excel workbook sync
   */
  async syncCustomerDailyExcel(customerId: string, dateKey: string): Promise<string | null> {
    const lockKey = `${customerId}:${dateKey}`;
    const prev = excelSyncQueues.get(lockKey) || Promise.resolve();
    let savedPath: string | null = null;

    const next = prev
      .then(async () => {
        const { buffer } = await this.exportCustomerBookingsExcel(customerId, dateKey);
        savedPath = await localStorageService.saveCustomerDailyExcel(customerId, dateKey, buffer);
      })
      .catch((err) => {
        console.error(`[Bookify Excel] Failed to persist daily register for ${lockKey}:`, err);
      });

    excelSyncQueues.set(lockKey, next);
    await next;
    if (excelSyncQueues.get(lockKey) === next) {
      excelSyncQueues.delete(lockKey);
    }
    return savedPath;
  }

  /**
   * IDOR-isolated PDF retrieval with stale-layout invalidation and on-demand regeneration
   */
  async getCustomerBookingPdf(customerId: string, idOrBookingId: string): Promise<{ buffer: Buffer; fileName: string } | null> {
    const booking = await this.getCustomerBookingById(customerId, idOrBookingId);
    if (!booking) return null;

    const isStale = (booking.pdfLayoutVersion || 1) < PDF_LAYOUT_VERSION;
    let buffer = isStale ? null : await localStorageService.readBookingPdf(booking.bookingId);
    if (!buffer || booking.pdfStatus !== 'READY' || isStale) {
      buffer = await pdfService.processBookingPdf(booking);
    }
    if (!buffer) {
      throw new Error('Shipment PDF could not be generated. Please retry shortly.');
    }

    const safeFileName = `${String(booking.bookingId).replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
    return { buffer, fileName: safeFileName };
  }

  /**
   * IDOR-isolated Bulk PDF export (4 compact slips per A4 page)
   */
  async exportCustomerBookingsPdf(
    customerId: string,
    dateKey?: string,
    bookingIds?: string[]
  ): Promise<{ buffer: Buffer; fileName: string }> {
    const targetDate = dateKey || counterService.getIstDateKey();
    const { items } = await this.getCustomerTodayBookings(customerId, targetDate);
    let selected = items || [];
    if (Array.isArray(bookingIds) && bookingIds.length > 0) {
      const uniqueIds = Array.from(new Set(bookingIds.map((id) => String(id).trim()).filter(Boolean)));
      if (uniqueIds.length > 200) {
        throw new Error('Batch PDF limit is 200 slips per request.');
      }
      const byId = new Map<string, any>();
      for (const b of items || []) {
        if (b?.bookingId) byId.set(String(b.bookingId), b);
        if (b?._id) byId.set(String(b._id), b);
      }
      const ordered: any[] = [];
      for (const reqId of uniqueIds) {
        const found = byId.get(reqId) ?? (await this.getCustomerBookingById(customerId, reqId));
        if (!found) {
          throw new Error('One or more requested bookings were not found or access denied.');
        }
        ordered.push(found);
      }
      selected = ordered;
    }
    if (selected.length === 0) {
      throw new Error(`No bookings found for ${targetDate}`);
    }
    if (selected.length > 200) {
      throw new Error('Batch PDF limit is 200 slips per request.');
    }
    const buffer = await pdfService.generateBulkShipmentSlipsPdf(selected);
    const fileName = `Bookify_Bulk_Slips_${targetDate}.pdf`;
    return { buffer, fileName };
  }
}

export const bookingService = new BookingService();
