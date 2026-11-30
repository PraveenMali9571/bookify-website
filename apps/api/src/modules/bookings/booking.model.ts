import mongoose, { Schema, Document } from 'mongoose';
import { IBooking, BookingStatus, CustomerType } from '@bookify/shared-types';

export interface BookingDocument extends Omit<IBooking, '_id'>, Document {
  pdfAttemptCount?: number;
  pdfNextRetryAt?: Date;
}

const AddressSchema = new Schema(
  {
    contactPerson: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    alternateMobile: { type: String, trim: true },
    addressLine1: { type: String, required: true, trim: true },
    addressLine2: { type: String, trim: true },
    landmark: { type: String, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true },
    preferredPickupDate: { type: String },
    preferredTimeSlot: { type: String },
  },
  { _id: false }
);

const ParcelSchema = new Schema(
  {
    parcelType: { type: String, enum: ['DOCUMENT', 'PACKAGE'], required: true },
    contentsDescription: { type: String, required: true, trim: true },
    actualWeightKg: { type: Number, required: true },
    lengthCm: { type: Number, required: true },
    widthCm: { type: Number, required: true },
    heightCm: { type: Number, required: true },
    volumetricWeightKg: { type: Number },
    chargeableWeightKg: { type: Number },
    declaredValueInr: { type: Number },
    hasRestrictedItems: { type: Boolean, default: false },
    termsAccepted: { type: Boolean, required: true },
  },
  { _id: false }
);

const ShipmentBillingSchema = new Schema(
  {
    paymentMode: { type: String, enum: ['PREPAID', 'COD'], required: true },
    codAmount: { type: Number, default: 0 },
    invoiceNumber: { type: String, trim: true },
    ewayBillNumber: { type: String, trim: true },
    boxesCount: { type: Number, default: 1 },
    declaredValue: { type: Number, default: 0 },
  },
  { _id: false }
);

const CustomFieldSchema = new Schema(
  {
    key: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    fieldType: { type: String, enum: ['TEXT', 'NUMBER', 'DATE'], required: true },
    value: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const BookingSchema = new Schema<BookingDocument>(
  {
    bookingId: { type: String, required: true, unique: true, index: true },
    bookingIdFormatVersion: {
      type: String,
      enum: ['LEGACY_BKF', 'UNIFIED_V1'],
      default: 'LEGACY_BKF',
    },
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer', index: true },
    customerCustomId: { type: String, trim: true, index: true },
    customerCode: { type: String, trim: true, uppercase: true, index: true },
    dailySerial: { type: Number, index: true },
    dateKey: { type: String, trim: true, index: true },
    idempotencyKey: { type: String, trim: true },
    senderBusiness: {
      businessName: { type: String, trim: true },
      businessLogoUrl: { type: String, trim: true },
    },
    customer: {
      name: { type: String, required: true, trim: true },
      mobile: { type: String, required: true, trim: true, index: true },
      email: { type: String, trim: true },
      customerType: {
        type: String,
        enum: ['INDIVIDUAL', 'SHOP', 'ONLINE_SELLER', 'BUSINESS'],
        default: 'INDIVIDUAL',
      },
    },
    pickupAddress: { type: AddressSchema, required: true },
    receiverAddress: { type: AddressSchema, required: true },
    parcel: { type: ParcelSchema, required: true },
    shipmentBilling: { type: ShipmentBillingSchema },
    handlingInstructions: [{ type: String, enum: ['FRAGILE', 'KEEP_DRY', 'THIS_SIDE_UP', 'DO_NOT_BEND'] }],
    customFields: [{ type: CustomFieldSchema }],
    status: {
      type: String,
      enum: [
        'PENDING_REVIEW',
        'APPROVED',
        'PROCESSING',
        'DISPATCHED',
        'IN_TRANSIT',
        'OUT_FOR_DELIVERY',
        'DELIVERED',
        'REJECTED',
        'CANCELLED',
      ],
      default: 'PENDING_REVIEW',
      index: true,
    },
    statusHistory: [
      {
        status: { type: String, required: true },
        changedBy: { type: String },
        notes: { type: String },
        timestamp: { type: Date, default: Date.now },
      },
    ],
    assignedCarrier: { type: String },
    carrierTrackingNumber: { type: String },
    internalNotes: { type: String },
    estimatedPriceInr: { type: Number },
    finalPriceInr: { type: Number },
    pickup: {
      type: new Schema(
        {
          status: { type: String, enum: ['PENDING', 'COMPLETED'], required: true },
          completedAt: { type: Date },
          recordedBy: { type: String, trim: true },
          recordedAt: { type: Date },
          notes: { type: String, trim: true },
          correctionReason: { type: String, trim: true },
        },
        { _id: false }
      ),
      default: undefined,
    },
    payment: {
      type: new Schema(
        {
          status: { type: String, enum: ['PENDING', 'COMPLETED'], required: true },
          amountInr: { type: Number },
          completedAt: { type: Date },
          reference: { type: String, trim: true },
          mode: {
            type: String,
            enum: ['CASH', 'UPI', 'BANK_TRANSFER', 'COD', 'PREPAID', 'OTHER'],
          },
          recordedBy: { type: String, trim: true },
          recordedAt: { type: Date },
          notes: { type: String, trim: true },
          correctionReason: { type: String, trim: true },
        },
        { _id: false }
      ),
      default: undefined,
    },
    pdfStatus: {
      type: String,
      enum: ['PENDING', 'READY', 'FAILED'],
      default: 'PENDING',
      index: true,
    },
    pdfUrl: { type: String, trim: true },
    pdfError: { type: String },
    pdfGeneratedAt: { type: Date },
    pdfLayoutVersion: { type: Number, default: 2 },
    pdfAttemptCount: { type: Number, default: 0 },
    pdfNextRetryAt: { type: Date, index: true },
    syncedToGoogleSheets: { type: Boolean, default: false },
    sheetsSyncedAt: { type: Date },
  },
  { timestamps: true }
);

BookingSchema.index({ createdAt: -1 });
BookingSchema.index(
  { customerId: 1, dateKey: 1, dailySerial: 1 },
  { unique: true, partialFilterExpression: { customerId: { $exists: true }, dailySerial: { $exists: true } } }
);
BookingSchema.index({ customerId: 1, createdAt: -1 });
BookingSchema.index({ customerId: 1, dateKey: 1, status: 1 });
BookingSchema.index({ customerId: 1, 'pickup.status': 1 });
BookingSchema.index({ customerId: 1, 'payment.status': 1 });
BookingSchema.index({ dateKey: 1, createdAt: -1 });
BookingSchema.index(
  { customerId: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } }
);

export const BookingModel = mongoose.model<BookingDocument>('Booking', BookingSchema);

