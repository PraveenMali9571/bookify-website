import { Router } from 'express';
import { sheetsController } from './sheets.controller.js';
import { authenticateJwt } from '../../middleware/auth.middleware.js';
import { requirePermission } from '../../middleware/rbac.middleware.js';

const router = Router();

// Protected Admin: Get sync job status
router.get(
  '/jobs',
  authenticateJwt,
  requirePermission('sheets.sync'),
  (req, res) => sheetsController.getSyncJobs(req, res)
);

// Protected Admin: Retry a failed sync job
router.post(
  '/jobs/:id/retry',
  authenticateJwt,
  requirePermission('sheets.sync'),
  (req, res) => sheetsController.retryJob(req, res)
);

export default router;

