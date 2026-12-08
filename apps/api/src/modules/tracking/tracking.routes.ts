import { Router } from 'express';
import { trackingController } from './tracking.controller.js';
import { authenticateJwt } from '../../middleware/auth.middleware.js';
import { authenticateCustomerJwt } from '../../middleware/customerAuth.middleware.js';
import { requirePermission } from '../../middleware/rbac.middleware.js';
import { validateRequest } from '../../middleware/validate.middleware.js';
import { rateLimiter } from '../../middleware/rateLimiter.middleware.js';
import { IndiaPostBulkTrackingRequestSchema } from '@bookify/validation';

const router = Router();

// Customer single consignment tracking (ownership enforced)
router.get(
  '/customer/:articleNumber',
  rateLimiter(30, 60 * 1000),
  authenticateCustomerJwt,
  (req, res) => trackingController.trackCustomerSingle(req, res)
);

// Admin single consignment tracking
router.get(
  '/admin/:articleNumber',
  authenticateJwt,
  requirePermission('bookings.view'),
  (req, res) => trackingController.trackAdminSingle(req, res)
);

// Admin bulk consignment tracking (up to 500 unique articles)
router.post(
  '/admin/bulk',
  authenticateJwt,
  requirePermission('bookings.view'),
  validateRequest(IndiaPostBulkTrackingRequestSchema),
  (req, res) => trackingController.trackAdminBulk(req, res)
);

export default router;
