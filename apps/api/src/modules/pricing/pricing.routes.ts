import { Router } from 'express';
import { pricingController } from './pricing.controller.js';
import { authenticateJwt } from '../../middleware/auth.middleware.js';
import { requirePermission } from '../../middleware/rbac.middleware.js';
import { validateRequest } from '../../middleware/validate.middleware.js';
import {
  PricingCalculateRequestSchema,
  CreatePricingRuleSchema,
} from '@bookify/validation';

const router = Router();

// =========================================================================
// STRICT SECURITY REQUIREMENT:
// All pricing endpoints are ADMIN/STAFF ONLY.
// Unauthorized visitors and unauthenticated API calls receive 401 / 403.
// =========================================================================

// List internal rate rules
router.get(
  '/rates',
  authenticateJwt,
  requirePermission('pricing.view'),
  (req, res) => pricingController.getAllRates(req, res)
);

// Create new rate rule
router.post(
  '/rates',
  authenticateJwt,
  requirePermission('pricing.create'),
  validateRequest(CreatePricingRuleSchema),
  (req, res) => pricingController.createRate(req, res)
);

// Update rate rule
router.patch(
  '/rates/:id',
  authenticateJwt,
  requirePermission('pricing.update'),
  (req, res) => pricingController.updateRate(req, res)
);

// Private Retail & Volumetric Calculator
router.post(
  '/calculate',
  authenticateJwt,
  requirePermission('pricing.calculate'),
  validateRequest(PricingCalculateRequestSchema),
  (req, res) => pricingController.calculatePrice(req, res)
);

export default router;

