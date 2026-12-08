import { Router } from 'express';
import { indiaPostController } from './india-post.controller.js';
import { authenticateJwt } from '../../middleware/auth.middleware.js';
import { requirePermission } from '../../middleware/rbac.middleware.js';
import { validateRequest } from '../../middleware/validate.middleware.js';
import { rateLimiter } from '../../middleware/rateLimiter.middleware.js';
import {
  IndiaPostRetailTariffRequestSchema,
  IndiaPostBusinessTariffRequestSchema,
} from '@bookify/validation';

const router = Router();

// Public retail tariff calculation (rate-limited)
router.post(
  '/tariffs/retail',
  rateLimiter(30, 60 * 1000),
  validateRequest(IndiaPostRetailTariffRequestSchema),
  (req, res) => indiaPostController.calculateRetailTariff(req, res)
);

// Admin-only business parcel tariff calculation
router.post(
  '/tariffs/business',
  authenticateJwt,
  requirePermission('pricing.calculate'),
  validateRequest(IndiaPostBusinessTariffRequestSchema),
  (req, res) => indiaPostController.calculateBusinessTariff(req, res)
);

export default router;
