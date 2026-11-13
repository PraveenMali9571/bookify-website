import { Request, Response } from 'express';
import { bookingService } from './booking.service.js';
import { sendSuccess, sendError } from '../../shared/utils/response.util.js';
import { logAuditEvent } from '../audit/audit.model.js';

export class BookingController {
  // Public endpoint for customer parcel booking request
  async createBooking(req: Request, res: Response): Promise<void> {
    try {
      const booking = await bookingService.createBooking(req.body);
      sendSuccess(
        res,
        {
          bookingId: booking.bookingId,
          status: booking.status,
          createdAt: booking.createdAt,
        },
        'Booking request submitted successfully. Our operations team will contact you shortly.',
        201
      );
    } catch (err: any) {
      sendError(res, err.message || 'Failed to submit booking request', 400);
    }
  }

  // Admin endpoint: List bookings with filters
  async getBookings(req: Request, res: Response): Promise<void> {
    try {
      const { status, search, page, limit } = req.query;
      const result = await bookingService.getBookings({
        status: status as any,
        search: search as string,
        page: page ? parseInt(page as string, 10) : 1,
        limit: limit ? parseInt(limit as string, 10) : 20,
      });
      sendSuccess(res, result, 'Bookings retrieved');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to fetch bookings', 500);
    }
  }

  // Admin endpoint: Get single booking detail
  async getBookingById(req: Request, res: Response): Promise<void> {
    try {
      const id = req.params.id as string;
      const booking = await bookingService.getBookingByBookingId(id);
      if (!booking) {
        sendError(res, 'Booking not found', 404);
        return;
      }
      sendSuccess(res, booking, 'Booking details retrieved');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to fetch booking', 500);
    }
  }

  // Admin endpoint: Update booking status (approve, reject, processing)
  async updateBookingStatus(req: Request, res: Response): Promise<void> {
    try {
      const id = req.params.id as string;
      const { status, notes, assignedCarrier, carrierTrackingNumber } = req.body;

      const updated = await bookingService.updateBookingStatus(
        id,
        status,
        req.user?.email,
        notes,
        assignedCarrier,
        carrierTrackingNumber
      );

      if (!updated) {
        sendError(res, 'Booking not found', 404);
        return;
      }

      await logAuditEvent({
        action: 'UPDATE_BOOKING_STATUS',
        performedBy: req.user?.id || 'admin',
        userEmail: req.user?.email,
        targetEntity: 'Booking',
        targetId: id,
        changes: { status, notes, assignedCarrier, carrierTrackingNumber },
        ipAddress: req.ip,
      });

      sendSuccess(res, updated, `Booking status updated to ${status}`);
    } catch (err: any) {
      sendError(res, err.message || 'Failed to update booking status', 400);
    }
  }
}

export const bookingController = new BookingController();

