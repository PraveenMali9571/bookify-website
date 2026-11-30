import { Router } from 'express';
import { customerController } from './customer.controller.js';
import { bookingController } from '../bookings/booking.controller.js';
import { validateRequest } from '../../middleware/validate.middleware.js';
import { rateLimiter } from '../../middleware/rateLimiter.middleware.js';
import { authenticateCustomerJwt } from '../../middleware/customerAuth.middleware.js';
import { authenticateJwt } from '../../middleware/auth.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { verifyCsrfOrigin } from '../../middleware/csrf.middleware.js';
import {
  CustomerRegistrationSchema,
  CustomerLoginSchema,
  PasswordSetupSchema,
  CustomerParcelBookingSchema,
  CustomerAddressUpdateSchema,
  CustomerBusinessProfileSchema,
  BusinessLogoUploadSchema,
  AdminCustomerRejectionSchema,
  AdminCustomerSuspendSchema,
} from '@bookify/validation';

const router = Router();

// ==========================================
// PUBLIC CUSTOMER ROUTES
// ==========================================

// POST /api/v1/customers/register (Rate-limited to 5 per minute per IP)
router.post(
  '/register',
  rateLimiter(5, 60 * 1000),
  validateRequest(CustomerRegistrationSchema),
  (req, res) => customerController.register(req, res)
);

// GET /api/v1/customers/verify-token (Rate-limited to 10 per minute per IP)
router.get(
  '/verify-token',
  rateLimiter(10, 60 * 1000),
  (req, res) => customerController.verifySetupToken(req, res)
);

// POST /api/v1/customers/setup-password (Rate-limited to 5 per minute per IP)
router.post(
  '/setup-password',
  rateLimiter(5, 60 * 1000),
  validateRequest(PasswordSetupSchema),
  (req, res) => customerController.setupPassword(req, res)
);

// POST /api/v1/customers/login (Rate-limited to 10 per minute per IP)
router.post(
  '/login',
  rateLimiter(10, 60 * 1000),
  validateRequest(CustomerLoginSchema),
  (req, res) => customerController.login(req, res)
);

// POST /api/v1/customers/refresh (Token rotation and silent refresh)
router.post('/refresh', verifyCsrfOrigin, (req, res) => customerController.refreshToken(req, res));

// POST /api/v1/customers/logout (Server-side revocation & cookie cleanup)
router.post('/logout', verifyCsrfOrigin, (req, res) => customerController.logout(req, res));

// ==========================================
// PROTECTED CUSTOMER ROUTES
// ==========================================

// GET /api/v1/customers/me
router.get('/me', authenticateCustomerJwt, (req, res) => customerController.me(req, res));

// PATCH /api/v1/customers/address
router.patch(
  '/address',
  verifyCsrfOrigin,
  authenticateCustomerJwt,
  validateRequest(CustomerAddressUpdateSchema),
  (req, res) => customerController.updateAddress(req, res)
);

// POST /api/v1/customers/business-logo
router.post(
  '/business-logo',
  verifyCsrfOrigin,
  authenticateCustomerJwt,
  validateRequest(BusinessLogoUploadSchema),
  (req, res) => customerController.uploadBusinessLogo(req, res)
);

// GET /api/v1/customers/business-logo/:fileName
router.get(
  '/business-logo/:fileName',
  authenticateCustomerJwt,
  (req, res) => customerController.getBusinessLogo(req, res)
);

// PATCH /api/v1/customers/business-profile
router.patch(
  '/business-profile',
  verifyCsrfOrigin,
  authenticateCustomerJwt,
  validateRequest(CustomerBusinessProfileSchema),
  (req, res) => customerController.updateBusinessProfile(req, res)
);

// POST /api/v1/customers/bookings
router.post(
  '/bookings',
  verifyCsrfOrigin,
  authenticateCustomerJwt,
  validateRequest(CustomerParcelBookingSchema),
  (req, res) => bookingController.customerCreateBooking(req, res)
);

// GET /api/v1/customers/bookings
router.get(
  '/bookings',
  authenticateCustomerJwt,
  (req, res) => bookingController.customerGetBookings(req, res)
);

// GET /api/v1/customers/bookings/today
router.get(
  '/bookings/today',
  authenticateCustomerJwt,
  (req, res) => bookingController.customerGetTodayBookings(req, res)
);

// GET /api/v1/customers/bookings/export/excel
router.get(
  '/bookings/export/excel',
  authenticateCustomerJwt,
  (req, res) => bookingController.customerExportExcel(req, res)
);

// GET /api/v1/customers/bookings/export/pdf
router.get(
  '/bookings/export/pdf',
  authenticateCustomerJwt,
  (req, res) => bookingController.customerExportBulkPdf(req, res)
);

// GET /api/v1/customers/bookings/:id/pdf
router.get(
  '/bookings/:id/pdf',
  authenticateCustomerJwt,
  (req, res) => bookingController.customerGetBookingPdf(req, res)
);

// GET /api/v1/customers/bookings/:id
router.get(
  '/bookings/:id',
  authenticateCustomerJwt,
  (req, res) => bookingController.customerGetBookingById(req, res)
);

// ==========================================
// ADMIN CUSTOMER MANAGEMENT ROUTES
// ==========================================

// GET /api/v1/customers/admin
router.get(
  '/admin',
  authenticateJwt,
  requireRole(['SUPER_ADMIN', 'OPERATIONS']),
  (req, res) => customerController.adminGetCustomers(req, res)
);

// GET /api/v1/customers/admin/:id
router.get(
  '/admin/:id',
  authenticateJwt,
  requireRole(['SUPER_ADMIN', 'OPERATIONS']),
  (req, res) => customerController.adminGetCustomerById(req, res)
);

// PATCH /api/v1/customers/admin/:id/approve
router.patch(
  '/admin/:id/approve',
  authenticateJwt,
  requireRole(['SUPER_ADMIN', 'OPERATIONS']),
  (req, res) => customerController.adminApproveCustomer(req, res)
);

// PATCH /api/v1/customers/admin/:id/reject
router.patch(
  '/admin/:id/reject',
  authenticateJwt,
  requireRole(['SUPER_ADMIN', 'OPERATIONS']),
  validateRequest(AdminCustomerRejectionSchema),
  (req, res) => customerController.adminRejectCustomer(req, res)
);

// PATCH /api/v1/customers/admin/:id/suspend
router.patch(
  '/admin/:id/suspend',
  authenticateJwt,
  requireRole(['SUPER_ADMIN', 'OPERATIONS']),
  validateRequest(AdminCustomerSuspendSchema),
  (req, res) => customerController.adminSuspendCustomer(req, res)
);

export default router;
