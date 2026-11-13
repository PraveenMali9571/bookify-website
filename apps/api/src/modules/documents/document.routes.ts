import { Router } from 'express';
import { documentController } from './document.controller.js';
import { authenticateJwt } from '../../middleware/auth.middleware.js';
import { requirePermission } from '../../middleware/rbac.middleware.js';

const router = Router();

// Public: Only verified public business credentials
router.get('/public', (req, res) => documentController.getPublicDocuments(req, res));

// Admin: All documents
router.get(
  '/',
  authenticateJwt,
  requirePermission('documents.view'),
  (req, res) => documentController.getAllDocuments(req, res)
);

// Admin: Upload / register new document
router.post(
  '/',
  authenticateJwt,
  requirePermission('documents.manage'),
  (req, res) => documentController.createDocument(req, res)
);

// Admin: Verify / change visibility
router.patch(
  '/:id/verification',
  authenticateJwt,
  requirePermission('documents.manage'),
  (req, res) => documentController.updateVerification(req, res)
);

export default router;

