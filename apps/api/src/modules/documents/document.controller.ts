import { Request, Response } from 'express';
import { BusinessDocumentModel } from './document.model.js';
import { sendSuccess, sendError } from '../../shared/utils/response.util.js';
import { logAuditEvent } from '../audit/audit.model.js';

export class DocumentController {
  // Public: List only VERIFIED and PUBLIC documents (e.g. GST, Udyam for client trust)
  async getPublicDocuments(req: Request, res: Response): Promise<void> {
    try {
      const docs = await BusinessDocumentModel.find({
        isPubliclyVisible: true,
        verificationStatus: 'VERIFIED',
      }).select('-__v');
      sendSuccess(res, docs, 'Approved business credentials');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to fetch credentials', 500);
    }
  }

  // Admin: List all documents including private ones
  async getAllDocuments(req: Request, res: Response): Promise<void> {
    try {
      const docs = await BusinessDocumentModel.find().sort({ createdAt: -1 });
      sendSuccess(res, docs, 'All business documents');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to fetch documents', 500);
    }
  }

  // Admin: Register a new business document
  async createDocument(req: Request, res: Response): Promise<void> {
    try {
      const doc = await BusinessDocumentModel.create(req.body);

      await logAuditEvent({
        action: 'REGISTER_DOCUMENT',
        performedBy: req.user?.id || 'admin',
        userEmail: req.user?.email,
        targetEntity: 'BusinessDocument',
        targetId: doc._id.toString(),
        changes: req.body,
        ipAddress: req.ip,
      });

      sendSuccess(res, doc, 'Document registered', 201);
    } catch (err: any) {
      sendError(res, err.message || 'Failed to register document', 400);
    }
  }

  // Admin: Verify / Change visibility
  async updateVerification(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { verificationStatus, isPubliclyVisible } = req.body;

      const doc = await BusinessDocumentModel.findByIdAndUpdate(
        id,
        {
          verificationStatus,
          isPubliclyVisible,
          verifiedBy: req.user?.email,
          updatedAt: new Date(),
        },
        { new: true }
      );

      if (!doc) {
        sendError(res, 'Document not found', 404);
        return;
      }

      await logAuditEvent({
        action: 'UPDATE_DOCUMENT_VERIFICATION',
        performedBy: req.user?.id || 'admin',
        userEmail: req.user?.email,
        targetEntity: 'BusinessDocument',
        targetId: id,
        changes: { verificationStatus, isPubliclyVisible },
        ipAddress: req.ip,
      });

      sendSuccess(res, doc, 'Document verification updated');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to update document', 400);
    }
  }
}

export const documentController = new DocumentController();

