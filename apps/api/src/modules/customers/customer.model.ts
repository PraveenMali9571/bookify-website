import mongoose, { Schema, Document } from 'mongoose';
import bcrypt from 'bcryptjs';
import { CustomerAccountStatus, ICustomer } from '@bookify/shared-types';

export interface CustomerDocument extends Omit<ICustomer, '_id'>, Document {
  passwordHash?: string;
  passwordSetupToken?: string;
  passwordSetupExpiresAt?: Date;
  tokenVersion: number;
  activeRefreshJtiHash?: string;
  sheetsSyncStatus?: 'PENDING' | 'SYNCED' | 'FAILED';
  lastSyncedAt?: Date;
  comparePassword(candidate: string): Promise<boolean>;
}

const AddressSchema = new Schema(
  {
    addressLine1: { type: String, required: true, trim: true },
    addressLine2: { type: String, trim: true },
    landmark: { type: String, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const CustomerSchema = new Schema<CustomerDocument>(
  {
    customerId: { type: String, trim: true },
    customerCode: { type: String, trim: true, uppercase: true },
    normalizedFirstName: { type: String, trim: true, uppercase: true },
    loginId: { type: String, trim: true, uppercase: true },
    identityVersion: { type: Number, default: 1 },
    fullName: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    email: { type: String, lowercase: true, trim: true },
    dob: { type: Date },
    businessName: { type: String, trim: true },
    businessLogoUrl: { type: String, trim: true },
    registeredAddress: { type: AddressSchema, required: true },
    status: {
      type: String,
      enum: ['PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'SUSPENDED'],
      default: 'PENDING_APPROVAL',
      required: true,
      index: true,
    },
    passwordHash: { type: String },
    passwordSetupToken: { type: String, select: false },
    passwordSetupExpiresAt: { type: Date, select: false },
    tokenVersion: { type: Number, default: 0 },
    activeRefreshJtiHash: { type: String, select: false },
    approvedBy: { type: String },
    approvedAt: { type: Date },
    rejectionReason: { type: String },
    suspendedAt: { type: Date },
    suspensionReason: { type: String },
    sheetsSyncStatus: {
      type: String,
      enum: ['PENDING', 'SYNCED', 'FAILED'],
      default: 'PENDING',
      index: true,
    },
    lastSyncedAt: { type: Date },
  },
  { timestamps: true, bufferCommands: false }
);

// Indexes
CustomerSchema.index({ mobile: 1 }, { unique: true });
CustomerSchema.index({ customerId: 1 }, { unique: true, sparse: true });
CustomerSchema.index(
  { customerCode: 1 },
  { unique: true, partialFilterExpression: { customerCode: { $type: 'string', $gt: '' } } }
);
CustomerSchema.index(
  { loginId: 1 },
  { unique: true, partialFilterExpression: { loginId: { $type: 'string', $gt: '' } } }
);
CustomerSchema.index({ normalizedFirstName: 1 });
CustomerSchema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { email: { $type: 'string', $gt: '' } } }
);
CustomerSchema.index({ status: 1, createdAt: -1 });
CustomerSchema.index({ passwordSetupToken: 1 }, { sparse: true });

CustomerSchema.methods.comparePassword = async function (candidate: string): Promise<boolean> {
  if (!this.passwordHash) return false;
  return bcrypt.compare(candidate, this.passwordHash);
};

export const CustomerModel = mongoose.model<CustomerDocument>('Customer', CustomerSchema);
