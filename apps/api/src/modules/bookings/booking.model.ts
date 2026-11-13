import mongoose, { Schema, Document } from 'mongoose';
import { IBooking, BookingStatus, CustomerType } from '@bookify/shared-types';

export interface BookingDocument extends IBooking, Document {}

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

const BookingSchema = new Schema<BookingDocument>(
  {
    bookingId: { type: String, required: true, unique: true, index: true },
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
    syncedToGoogleSheets: { type: Boolean, default: false },
    sheetsSyncedAt: { type: Date },
  },
  { timestamps: true }
);

BookingSchema.index({ createdAt: -1 });
BookingSchema.index({ 'customer.mobile': 1 });

export const BookingModel = mongoose.model<BookingDocument>('Booking', BookingSchema);

