import { Router } from 'express';
import { bookingController } from './booking.controller.js';
import { validateRequest } from '../../middleware/validate.middleware.js';
import { authenticateJwt } from '../../middleware/auth.middleware.js';
import { requirePermission } from '../../middleware/rbac.middleware.js';
import { rateLimiter } from '../../middleware/rateLimiter.middleware.js';
import { CreateBookingRequestSchema } from '@bookify/validation';

const router = Router();

// Public: Submit booking request (Rate limited to 15 per minute per IP to prevent spam)
router.post(
  '/',
  rateLimiter(15, 60 * 1000),
  validateRequest(CreateBookingRequestSchema),
  (req, res) => bookingController.createBooking(req, res)
);

// Protected Admin: List all bookings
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

// Protected Admin: Update booking status (Approve / Reject / Assign Carrier)
router.patch(
  '/:id/status',
  authenticateJwt,
  requirePermission('bookings.manage'),
  (req, res) => bookingController.updateBookingStatus(req, res)
);

export default router;

