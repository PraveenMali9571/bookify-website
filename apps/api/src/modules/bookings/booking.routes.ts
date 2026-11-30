import { Router } from 'express';
import { bookingController } from './booking.controller.js';
import { validateRequest } from '../../middleware/validate.middleware.js';
import { authenticateJwt } from '../../middleware/auth.middleware.js';
import { requirePermission, requireRole } from '../../middleware/rbac.middleware.js';
import { rateLimiter } from '../../middleware/rateLimiter.middleware.js';
import {
  CreateBookingRequestSchema,
  AdminUpdateBookingStatusSchema,
  AdminUpdateBookingDetailsSchema,
  AdminUpdatePickupSchema,
  AdminUpdatePaymentSchema,
  AdminBulkBookingUpdateSchema,
  CustomFieldDefinitionSchema,
  AdminCustomFieldDefinitionUpdateSchema,
} from '@bookify/validation';

const router = Router();

// Public: Submit booking request (Rate limited to 15 per minute per IP to prevent spam)
router.post(
  '/',
  rateLimiter(15, 60 * 1000),
  validateRequest(CreateBookingRequestSchema),
  (req, res) => bookingController.createBooking(req, res)
);

// ==========================================
// STATIC ADMIN ROUTES (must precede /:id)
// ==========================================

router.get(
  '/admin/customers',
  authenticateJwt,
  requirePermission('bookings.view'),
  (req, res) => bookingController.adminGetCustomersSummary(req, res)
);

router.get(
  '/admin/customers/:customerId/calendar',
  authenticateJwt,
  requirePermission('bookings.view'),
  (req, res) => bookingController.adminGetCustomerCalendar(req, res)
);

router.get(
  '/admin/customers/:customerId/by-date',
  authenticateJwt,
  requirePermission('bookings.view'),
  (req, res) => bookingController.adminGetCustomerDateBookings(req, res)
);

router.get(
  '/admin/customers/:customerId/pdf',
  authenticateJwt,
  requirePermission('bookings.view'),
  (req, res) => bookingController.adminGetBatchBookingsPdf(req, res)
);

router.get(
  '/admin/export/excel',
  authenticateJwt,
  requirePermission('bookings.view'),
  (req, res) => bookingController.adminExportExcel(req, res)
);

router.patch(
  '/admin/bulk',
  authenticateJwt,
  requirePermission('bookings.manage'),
  validateRequest(AdminBulkBookingUpdateSchema),
  (req, res) => bookingController.adminBulkUpdateBookings(req, res)
);

router.get(
  '/admin/custom-fields',
  authenticateJwt,
  requirePermission('bookings.view'),
  (req, res) => bookingController.adminGetCustomFieldDefinitions(req, res)
);

router.post(
  '/admin/custom-fields',
  authenticateJwt,
  requireRole(['SUPER_ADMIN']),
  validateRequest(CustomFieldDefinitionSchema),
  (req, res) => bookingController.adminCreateCustomFieldDefinition(req, res)
);

router.patch(
  '/admin/custom-fields/:id',
  authenticateJwt,
  requireRole(['SUPER_ADMIN']),
  validateRequest(AdminCustomFieldDefinitionUpdateSchema),
  (req, res) => bookingController.adminUpdateCustomFieldDefinition(req, res)
);

// ==========================================
// GLOBAL & INDIVIDUAL ADMIN BOOKING ROUTES
// ==========================================

// Protected Admin: List all bookings (supports customerId, dateKey, unlinkedOnly, status, search)
router.get(
  '/',
  authenticateJwt,
  requirePermission('bookings.view'),
  (req, res) => bookingController.getBookings(req, res)
);

// Protected Admin: Get specific booking
router.get(
  '/:id',
  authenticateJwt,
  requirePermission('bookings.view'),
  (req, res) => bookingController.getBookingById(req, res)
);

// Protected Admin: Download single booking PDF slip
router.get(
  '/:id/pdf',
  authenticateJwt,
  requirePermission('bookings.view'),
  (req, res) => bookingController.adminGetSingleBookingPdf(req, res)
);

// Protected Admin: Update booking details (Prefilled Form)
router.patch(
  '/:id',
  authenticateJwt,
  requirePermission('bookings.manage'),
  validateRequest(AdminUpdateBookingDetailsSchema),
  (req, res) => bookingController.adminUpdateBookingDetails(req, res)
);

// Protected Admin: Update booking status (SEC-0005 fixed with Zod validation)
router.patch(
  '/:id/status',
  authenticateJwt,
  requirePermission('bookings.manage'),
  validateRequest(AdminUpdateBookingStatusSchema),
  (req, res) => bookingController.updateBookingStatus(req, res)
);

// Protected Admin: Update pickup state
router.patch(
  '/:id/pickup',
  authenticateJwt,
  requirePermission('bookings.manage'),
  validateRequest(AdminUpdatePickupSchema),
  (req, res) => bookingController.adminUpdateBookingPickup(req, res)
);

// Protected Admin: Record or correct payment state
router.patch(
  '/:id/payment',
  authenticateJwt,
  requirePermission('bookings.manage'),
  validateRequest(AdminUpdatePaymentSchema),
  (req, res) => bookingController.adminUpdateBookingPayment(req, res)
);

export default router;
