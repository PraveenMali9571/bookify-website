import { Router } from 'express';
import { leadController } from './lead.controller.js';
import { validateRequest } from '../../middleware/validate.middleware.js';
import { authenticateJwt } from '../../middleware/auth.middleware.js';
import { requirePermission } from '../../middleware/rbac.middleware.js';
import { rateLimiter } from '../../middleware/rateLimiter.middleware.js';
import {
  CreateLeadRequestSchema,
  VisitorLeadRequestSchema,
} from '@bookify/validation';

const router = Router();

// Public: Submit Connect Form
router.post(
  '/connect',
  rateLimiter(15, 60 * 1000),
  validateRequest(CreateLeadRequestSchema),
  (req, res) => leadController.createConnectLead(req, res)
);

// Public: Submit Visitor Popup Lead
router.post(
  '/visitor',
  rateLimiter(20, 60 * 1000),
  validateRequest(VisitorLeadRequestSchema),
  (req, res) => leadController.createVisitorPopupLead(req, res)
);

// Admin: Get all leads
router.get(
  '/',
  authenticateJwt,
  requirePermission('leads.view'),
  (req, res) => leadController.getAllLeads(req, res)
);

export default router;

