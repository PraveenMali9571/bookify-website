import mongoose, { Schema, Document } from 'mongoose';
import { IBusinessDocument, DocumentType } from '@bookify/shared-types';

export interface BusinessDocumentDocument extends Omit<IBusinessDocument, '_id'>, Document {}

const BusinessDocumentSchema = new Schema<BusinessDocumentDocument>(
  {
    documentName: { type: String, required: true, trim: true },
    documentType: {
      type: String,
      enum: [
        'GST_CERTIFICATE',
        'UDYAM_REGISTRATION',
        'SAN_CERTIFICATE',
        'TRADE_LICENSE',
        'CARRIER_AUTHORIZATION',
      ],
      required: true,
    },
    registrationNumber: { type: String, required: true, trim: true },
    issuingAuthority: { type: String, required: true, trim: true },
    issueDate: { type: Date, required: true },
    expiryDate: { type: Date },
    fileUrl: { type: String, required: true },
    fileSize: { type: Number, default: 0 },
    mimeType: { type: String, default: 'application/pdf' },
    isPubliclyVisible: { type: Boolean, default: false },
    verificationStatus: {
      type: String,
      enum: ['PENDING', 'VERIFIED', 'REJECTED'],
      default: 'PENDING',
    },
    verifiedBy: { type: String },
  },
  { timestamps: true }
);

BusinessDocumentSchema.index({ isPubliclyVisible: 1, verificationStatus: 1 });

export const BusinessDocumentModel = mongoose.model<BusinessDocumentDocument>(
  'BusinessDocument',
  BusinessDocumentSchema
);

