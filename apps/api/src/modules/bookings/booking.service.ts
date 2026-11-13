import { BookingModel, BookingDocument } from './booking.model.js';
import { BookingStatus, IBooking } from '@bookify/shared-types';
import { generateBookingId } from '../../shared/utils/bookingId.util.js';
import { calculateVolumetricWeight } from '../pricing/pricing.calculator.js';
import { sheetsService } from '../sheets/sheets.service.js';

export class BookingService {
  async createBooking(data: any): Promise<BookingDocument> {
    const bookingId = generateBookingId();

    const volWeight = calculateVolumetricWeight(
      data.parcel.lengthCm,
      data.parcel.widthCm,
      data.parcel.heightCm
    );
    const chargeable = Math.max(data.parcel.actualWeightKg, volWeight);

    const booking = new BookingModel({
      ...data,
      bookingId,
      parcel: {
        ...data.parcel,
        volumetricWeightKg: volWeight,
        chargeableWeightKg: chargeable,
      },
      status: 'PENDING_REVIEW',
      statusHistory: [
        {
          status: 'PENDING_REVIEW',
          notes: 'Booking request registered online. Pending administrative review.',
          timestamp: new Date(),
        },
      ],
      syncedToGoogleSheets: false,
    });

    const saved = await booking.save();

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
    page?: number;
    limit?: number;
  }): Promise<{ items: BookingDocument[]; total: number; page: number; totalPages: number }> {
    const page = Math.max(1, query.page || 1);
    const limit = Math.min(50, query.limit || 20);
    const skip = (page - 1) * limit;

    const filter: Record<string, any> = {};
    if (query.status) {
      filter.status = query.status;
    }
    if (query.search) {
      filter.$or = [
        { bookingId: { $regex: query.search, $options: 'i' } },
        { 'customer.name': { $regex: query.search, $options: 'i' } },
        { 'customer.mobile': { $regex: query.search, $options: 'i' } },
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
      totalPages: Math.ceil(total / limit),
    };
  }

  async getBookingByBookingId(bookingId: string): Promise<BookingDocument | null> {
    return BookingModel.findOne({ bookingId });
  }

  async updateBookingStatus(
    bookingId: string,
    newStatus: BookingStatus,
    adminEmail?: string,
    notes?: string,
    assignedCarrier?: string,
    carrierTrackingNumber?: string
  ): Promise<BookingDocument | null> {
    const booking = await BookingModel.findOne({ bookingId });
    if (!booking) return null;

    booking.status = newStatus;
    if (assignedCarrier) booking.assignedCarrier = assignedCarrier;
    if (carrierTrackingNumber) booking.carrierTrackingNumber = carrierTrackingNumber;

    booking.statusHistory.push({
      status: newStatus,
      changedBy: adminEmail || 'Admin',
      notes,
      timestamp: new Date(),
    });

    const updated = await booking.save();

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
}

export const bookingService = new BookingService();

