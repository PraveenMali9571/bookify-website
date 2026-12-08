import { Request, Response } from 'express';
import { bookingService } from './booking.service.js';
import { adminBookingService, ConflictError, ForbiddenError } from './adminBooking.service.js';
import { sendSuccess, sendError } from '../../shared/utils/response.util.js';
import { logAuditEvent } from '../audit/audit.model.js';
import { DatabaseUnavailableError } from '../customers/customer.service.js';
import { IstDateKeyRegex, MonthKeyRegex } from '@bookify/validation';

function handleAdminBookingError(res: Response, err: any, defaultStatus = 400): void {
  if (err instanceof DatabaseUnavailableError || err?.statusCode === 503) {
    sendError(res, err.message || 'Database temporarily unavailable', 503);
    return;
  }
  if (err instanceof ConflictError || err?.statusCode === 409) {
    sendError(res, err.message, 409);
    return;
  }
  if (err instanceof ForbiddenError || err?.statusCode === 403) {
    sendError(res, err.message, 403);
    return;
  }
  if (err?.message === 'Booking not found' || err?.message === 'Customer not found' || err?.message === 'Custom field definition not found') {
    sendError(res, err.message, 404);
    return;
  }
  sendError(res, err?.message || 'Booking operation failed', defaultStatus);
}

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
      const { status, search, customerId, dateKey, unlinkedOnly, page, limit } = req.query;
      const result = await bookingService.getBookings({
        status: status as any,
        search: search as string,
        customerId: customerId as string | undefined,
        dateKey: dateKey as string | undefined,
        unlinkedOnly: unlinkedOnly === 'true',
        page: page ? parseInt(page as string, 10) : 1,
        limit: limit ? parseInt(limit as string, 10) : 20,
      });
      sendSuccess(res, result, 'Bookings retrieved');
    } catch (err: any) {
      handleAdminBookingError(res, err, 500);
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
      const { status, notes, assignedCarrier, carrierTrackingNumber, finalPriceInr } = req.body;

      const updated = await bookingService.updateBookingStatus(
        id,
        status,
        req.user?.email,
        notes,
        assignedCarrier,
        carrierTrackingNumber,
        finalPriceInr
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
        changes: { status, notes, assignedCarrier, carrierTrackingNumber, finalPriceInr },
        ipAddress: req.ip,
      });

      sendSuccess(res, updated, `Booking status updated to ${status}`);
    } catch (err: any) {
      handleAdminBookingError(res, err, 400);
    }
  }

  // ==========================================
  // ADMIN CUSTOMER-CENTRIC BOOKING ENDPOINTS
  // ==========================================

  async adminGetCustomersSummary(req: Request, res: Response): Promise<void> {
    try {
      const { search, customerStatus, operationalFilter, page, limit } = req.query;
      const result = await adminBookingService.getAdminCustomerSummaries({
        search: search as string | undefined,
        customerStatus: customerStatus as string | undefined,
        operationalFilter: operationalFilter as string | undefined,
        page: page ? parseInt(page as string, 10) : 1,
        limit: limit ? parseInt(limit as string, 10) : 18,
      });
      sendSuccess(res, result, 'Customer booking summaries retrieved');
    } catch (err: any) {
      handleAdminBookingError(res, err, 500);
    }
  }

  async adminGetCustomerCalendar(req: Request, res: Response): Promise<void> {
    try {
      const customerId = req.params.customerId as string;
      const month = (req.query.month as string) || '';
      if (!MonthKeyRegex.test(month)) {
        sendError(res, 'Invalid month format. Expected YYYY-MM.', 400);
        return;
      }
      const result = await adminBookingService.getCustomerCalendarSummary(customerId, month);
      sendSuccess(res, result, 'Customer calendar summary retrieved');
    } catch (err: any) {
      handleAdminBookingError(res, err, 400);
    }
  }

  async adminGetCustomerDateBookings(req: Request, res: Response): Promise<void> {
    try {
      const customerId = req.params.customerId as string;
      const date = (req.query.date as string) || '';
      if (!IstDateKeyRegex.test(date)) {
        sendError(res, 'Invalid date format. Expected YYYY-MM-DD.', 400);
        return;
      }
      const { status, pickupStatus, paymentStatus, search, page, limit } = req.query;
      const result = await adminBookingService.getCustomerDateBookings(customerId, date, {
        status: status as string | undefined,
        pickupStatus: pickupStatus as string | undefined,
        paymentStatus: paymentStatus as string | undefined,
        search: search as string | undefined,
        page: page ? parseInt(page as string, 10) : 1,
        limit: limit ? parseInt(limit as string, 10) : 20,
      });
      sendSuccess(res, result, 'Date-wise bookings retrieved');
    } catch (err: any) {
      handleAdminBookingError(res, err, 400);
    }
  }

  async adminUpdateBookingDetails(req: Request, res: Response): Promise<void> {
    try {
      const id = req.params.id as string;
      const updated = await adminBookingService.updateBookingDetails(
        id,
        req.body,
        { id: req.user?.id || 'admin', email: req.user?.email, role: req.user?.role || 'OPERATIONS' },
        { ip: req.ip, userAgent: req.get('user-agent') }
      );
      sendSuccess(res, updated, 'Booking details updated');
    } catch (err: any) {
      handleAdminBookingError(res, err, 400);
    }
  }

  async adminUpdateBookingPickup(req: Request, res: Response): Promise<void> {
    try {
      const id = req.params.id as string;
      const updated = await adminBookingService.updateBookingPickup(
        id,
        req.body,
        { id: req.user?.id || 'admin', email: req.user?.email, role: req.user?.role || 'OPERATIONS' },
        { ip: req.ip, userAgent: req.get('user-agent') }
      );
      sendSuccess(res, updated, `Pickup status updated to ${req.body.status}`);
    } catch (err: any) {
      handleAdminBookingError(res, err, 400);
    }
  }

  async adminUpdateBookingPayment(req: Request, res: Response): Promise<void> {
    try {
      const id = req.params.id as string;
      const updated = await adminBookingService.updateBookingPayment(
        id,
        req.body,
        { id: req.user?.id || 'admin', email: req.user?.email, role: req.user?.role || 'OPERATIONS' },
        { ip: req.ip, userAgent: req.get('user-agent') }
      );
      sendSuccess(res, updated, `Payment status updated to ${req.body.status}`);
    } catch (err: any) {
      handleAdminBookingError(res, err, 400);
    }
  }

  async adminBulkUpdateBookings(req: Request, res: Response): Promise<void> {
    try {
      const result = await adminBookingService.bulkUpdateBookings(
        req.body,
        { id: req.user?.id || 'admin', email: req.user?.email, role: req.user?.role || 'OPERATIONS' },
        { ip: req.ip, userAgent: req.get('user-agent') }
      );
      sendSuccess(res, result, 'Bulk booking update processed');
    } catch (err: any) {
      handleAdminBookingError(res, err, 400);
    }
  }

  async adminExportExcel(req: Request, res: Response): Promise<void> {
    try {
      const customerId = req.query.customerId as string | undefined;
      const dateKey = req.query.date as string | undefined;
      if (dateKey && !IstDateKeyRegex.test(dateKey)) {
        sendError(res, 'Invalid date format. Expected YYYY-MM-DD.', 400);
        return;
      }
      const { buffer, fileName } = await adminBookingService.exportAdminBookingsExcel({
        customerId,
        dateKey,
      });
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('Content-Length', buffer.length);
      res.status(200).send(buffer);
    } catch (err: any) {
      handleAdminBookingError(res, err, 400);
    }
  }

  async adminGetSingleBookingPdf(req: Request, res: Response): Promise<void> {
    try {
      const id = req.params.id as string;
      const { buffer, fileName } = await adminBookingService.getAdminSingleBookingPdf(id);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('Content-Length', buffer.length);
      res.status(200).send(buffer);
    } catch (err: any) {
      handleAdminBookingError(res, err, 400);
    }
  }

  async adminGetBatchBookingsPdf(req: Request, res: Response): Promise<void> {
    try {
      const customerId = req.params.customerId as string;
      const dateKey = (req.query.date as string) || '';
      if (!IstDateKeyRegex.test(dateKey)) {
        sendError(res, 'Invalid date format. Expected YYYY-MM-DD.', 400);
        return;
      }
      const { buffer, fileName } = await adminBookingService.getAdminBatchBookingsPdf(
        customerId,
        dateKey
      );
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('Content-Length', buffer.length);
      res.status(200).send(buffer);
    } catch (err: any) {
      handleAdminBookingError(res, err, 400);
    }
  }

  async adminGetCustomFieldDefinitions(req: Request, res: Response): Promise<void> {
    try {
      const activeOnly = req.query.activeOnly === 'true';
      const items = await adminBookingService.getCustomFieldDefinitions(activeOnly);
      sendSuccess(res, items, 'Custom field definitions retrieved');
    } catch (err: any) {
      handleAdminBookingError(res, err, 500);
    }
  }

  async adminCreateCustomFieldDefinition(req: Request, res: Response): Promise<void> {
    try {
      const created = await adminBookingService.createCustomFieldDefinition(req.body, {
        id: req.user?.id || 'admin',
        email: req.user?.email,
      });
      sendSuccess(res, created, 'Custom field definition created', 201);
    } catch (err: any) {
      handleAdminBookingError(res, err, 400);
    }
  }

  async adminUpdateCustomFieldDefinition(req: Request, res: Response): Promise<void> {
    try {
      const id = req.params.id as string;
      const updated = await adminBookingService.updateCustomFieldDefinition(id, req.body, {
        id: req.user?.id || 'admin',
        email: req.user?.email,
      });
      sendSuccess(res, updated, 'Custom field definition updated');
    } catch (err: any) {
      handleAdminBookingError(res, err, 400);
    }
  }

  // ==========================================
  // CUSTOMER PORTAL ENDPOINTS
  // ==========================================

  async customerCreateBooking(req: Request, res: Response): Promise<void> {
    if (!req.customer) {
      sendError(res, 'Authentication required', 401);
      return;
    }

    try {
      const booking = await bookingService.createCustomerBooking(req.customer, req.body);
      const isReplay = booking.idempotentReplay;
      if (isReplay) {
        res.setHeader('Idempotent-Replay', 'true');
      }

      sendSuccess(
        res,
        {
          _id: booking._id,
          bookingId: booking.bookingId,
          bookingIdFormatVersion: booking.bookingIdFormatVersion || 'UNIFIED_V1',
          customerCode: booking.customerCode,
          dailySerial: booking.dailySerial,
          dateKey: booking.dateKey,
          status: booking.status,
          createdAt: booking.createdAt,
        },
        isReplay
          ? 'Existing booking returned (Idempotency matched).'
          : `Parcel booked successfully! Parcel / Bag ID ${booking.bookingId} assigned.`,
        isReplay ? 200 : 201
      );
    } catch (err: any) {
      sendError(res, err.message || 'Failed to submit booking', 400);
    }
  }

  async customerGetBookings(req: Request, res: Response): Promise<void> {
    if (!req.customer) {
      sendError(res, 'Authentication required', 401);
      return;
    }

    try {
      const { page, limit, status, search } = req.query;
      const result = await bookingService.getCustomerBookings(req.customer.id, {
        page: page ? parseInt(page as string, 10) : 1,
        limit: limit ? parseInt(limit as string, 10) : 20,
        status: status as string,
        search: search as string,
      });
      sendSuccess(res, result, 'Customer bookings retrieved');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to fetch bookings', 500);
    }
  }

  async customerGetTodayBookings(req: Request, res: Response): Promise<void> {
    if (!req.customer) {
      sendError(res, 'Authentication required', 401);
      return;
    }

    try {
      const dateKey = req.query.date as string | undefined;
      const result = await bookingService.getCustomerTodayBookings(req.customer.id, dateKey);
      sendSuccess(res, result, "Today's daily register retrieved");
    } catch (err: any) {
      sendError(res, err.message || 'Failed to fetch daily register', 500);
    }
  }

  async customerGetBookingById(req: Request, res: Response): Promise<void> {
    if (!req.customer) {
      sendError(res, 'Authentication required', 401);
      return;
    }

    try {
      const id = req.params.id as string;
      const booking = await bookingService.getCustomerBookingById(req.customer.id, id);
      if (!booking) {
        sendError(res, 'Booking not found', 404);
        return;
      }
      sendSuccess(res, booking, 'Booking details retrieved');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to fetch booking', 500);
    }
  }

  async customerExportExcel(req: Request, res: Response): Promise<void> {
    if (!req.customer) {
      sendError(res, 'Authentication required', 401);
      return;
    }

    try {
      const dateKey = req.query.date as string | undefined;
      const { buffer, fileName } = await bookingService.exportCustomerBookingsExcel(req.customer.id, dateKey);

      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      );
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('Content-Length', buffer.length);
      res.status(200).send(buffer);
    } catch (err: any) {
      sendError(res, err.message || 'Failed to generate Excel export', 500);
    }
  }

  async customerGetBookingPdf(req: Request, res: Response): Promise<void> {
    if (!req.customer) {
      sendError(res, 'Authentication required', 401);
      return;
    }

    try {
      const id = req.params.id as string;
      const result = await bookingService.getCustomerBookingPdf(req.customer.id, id);
      if (!result) {
        sendError(res, 'Booking not found', 404);
        return;
      }

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${result.fileName}"`);
      res.setHeader('Content-Length', result.buffer.length);
      res.setHeader('Cache-Control', 'private, no-store');
      res.status(200).send(result.buffer);
    } catch (err: any) {
      sendError(res, err.message || 'Failed to retrieve shipment PDF', 500);
    }
  }

  async customerExportBulkPdf(req: Request, res: Response): Promise<void> {
    if (!req.customer) {
      sendError(res, 'Authentication required', 401);
      return;
    }

    try {
      const dateKey = req.query.date as string | undefined;
      const rawIds = typeof req.query.ids === 'string' ? req.query.ids : '';
      const bookingIds = rawIds
        ? rawIds
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;
      const { buffer, fileName } = await bookingService.exportCustomerBookingsPdf(
        req.customer.id,
        dateKey,
        bookingIds
      );

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
      res.setHeader('Content-Length', buffer.length);
      res.setHeader('Cache-Control', 'private, no-store');
      res.status(200).send(buffer);
    } catch (err: any) {
      const msg = err.message || 'Failed to generate bulk shipment PDF';
      const status = msg.includes('access denied') || msg.includes('not found') ? 403 : 400;
      sendError(res, msg, status);
    }
  }
}

export const bookingController = new BookingController();

