import mongoose from 'mongoose';
import { Request, Response } from 'express';
import { BusinessDocumentModel } from './document.model.js';
import { sendSuccess, sendError } from '../../shared/utils/response.util.js';
import { logAuditEvent } from '../audit/audit.model.js';

const SAMPLE_DOCS: any[] = [
  {
    _id: 'doc-gst-01',
    documentName: 'GST Registration Certificate (Bookify)',
    documentType: 'GST_CERTIFICATE',
    registrationNumber: '08AAAAA0000A1Z5',
    issuingAuthority: 'Government of India & Government of Rajasthan',
    issueDate: new Date('2024-04-01'),
    fileUrl: '/docs/gst-certificate.pdf',
    fileSize: 1048576,
    mimeType: 'application/pdf',
    isPubliclyVisible: true,
    verificationStatus: 'VERIFIED',
    createdAt: new Date(),
  },
  {
    _id: 'doc-udyam-02',
    documentName: 'Udyam MSME Registration Certificate',
    documentType: 'UDYAM_REGISTRATION',
    registrationNumber: 'UDYAM-RJ-40-0012345',
    issuingAuthority: 'Ministry of Micro, Small & Medium Enterprises',
    issueDate: new Date('2024-05-15'),
    fileUrl: '/docs/udyam-registration.pdf',
    fileSize: 524288,
    mimeType: 'application/pdf',
    isPubliclyVisible: true,
    verificationStatus: 'VERIFIED',
    createdAt: new Date(),
  },
];

let memoryDocs: any[] = [...SAMPLE_DOCS];

export class DocumentController {
  // Public: List only VERIFIED and PUBLIC documents
  async getPublicDocuments(req: Request, res: Response): Promise<void> {
    try {
      const isDbConnected = mongoose.connection.readyState === 1;
      if (!isDbConnected) {
        sendSuccess(res, memoryDocs.filter((d) => d.isPubliclyVisible && d.verificationStatus === 'VERIFIED'), 'Approved credentials');
        return;
      }
      const docs = await BusinessDocumentModel.find({
        isPubliclyVisible: true,
        verificationStatus: 'VERIFIED',
      }).select('-__v').lean();
      sendSuccess(res, docs, 'Approved business credentials');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to fetch credentials', 500);
    }
  }

  // Admin: List all documents including private ones
  async getAllDocuments(req: Request, res: Response): Promise<void> {
    try {
      const isDbConnected = mongoose.connection.readyState === 1;
      if (!isDbConnected) {
        sendSuccess(res, memoryDocs, 'All business documents');
        return;
      }
      const docs = await BusinessDocumentModel.find().sort({ createdAt: -1 }).lean();
      sendSuccess(res, docs, 'All business documents');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to fetch documents', 500);
    }
  }

  // Admin: Register a new business document
  async createDocument(req: Request, res: Response): Promise<void> {
    try {
      const isDbConnected = mongoose.connection.readyState === 1;
      let doc: any;
      if (isDbConnected) {
        doc = await BusinessDocumentModel.create(req.body);
      } else {
        doc = { ...req.body, _id: `doc-mem-${Date.now()}`, createdAt: new Date() };
        memoryDocs.unshift(doc);
      }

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
      const id = req.params.id as string;
      const { verificationStatus, isPubliclyVisible } = req.body;
      const isDbConnected = mongoose.connection.readyState === 1;

      if (!isDbConnected) {
        const idx = memoryDocs.findIndex((d) => d._id === id);
        if (idx === -1) {
          sendError(res, 'Document not found', 404);
          return;
        }
        memoryDocs[idx] = { ...memoryDocs[idx], verificationStatus, isPubliclyVisible, verifiedBy: req.user?.email };
        sendSuccess(res, memoryDocs[idx], 'Document verification updated');
        return;
      }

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
