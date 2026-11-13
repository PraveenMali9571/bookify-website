import mongoose, { Schema, Document } from 'mongoose';
import { ILead, IWebsiteVisitorLead } from '@bookify/shared-types';

export interface LeadDocument extends Omit<ILead, '_id'>, Document {}
export interface WebsiteVisitorLeadDocument extends Omit<IWebsiteVisitorLead, '_id'>, Document {}

const LeadSchema = new Schema<LeadDocument>(
  {
    leadId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true, index: true },
    email: { type: String, trim: true },
    customerType: {
      type: String,
      enum: ['INDIVIDUAL', 'SHOP', 'ONLINE_SELLER', 'BUSINESS'],
      default: 'INDIVIDUAL',
    },
    monthlyParcelVolume: { type: String },
    shippingRequirement: { type: String, required: true },
    pickupRequirement: { type: Boolean, default: true },
    preferredContactMethod: {
      type: String,
      enum: ['WHATSAPP', 'PHONE', 'EMAIL'],
      default: 'WHATSAPP',
    },
    message: { type: String },
    source: {
      type: String,
      enum: ['CONNECT_FORM', 'VISITOR_POPUP', 'BUSINESS_SHIPPING', 'PHONE_CALL'],
      default: 'CONNECT_FORM',
    },
    status: {
      type: String,
      enum: ['NEW', 'CONTACTED', 'QUALIFIED', 'CONVERTED', 'CLOSED'],
      default: 'NEW',
    },
    contactConsent: { type: Boolean, required: true, default: true },
    syncedToGoogleSheets: { type: Boolean, default: false },
    assignedTo: { type: String },
  },
  { timestamps: true }
);

export const LeadModel = mongoose.model<LeadDocument>('Lead', LeadSchema);

const WebsiteVisitorLeadSchema = new Schema<WebsiteVisitorLeadDocument>(
  {
    name: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    customerType: { type: String, enum: ['INDIVIDUAL', 'SHOP', 'ONLINE_SELLER', 'BUSINESS'] },
    shippingRequirement: { type: String },
    contactConsent: { type: Boolean, required: true, default: true },
    pageVisited: { type: String, default: '/' },
    sessionId: { type: String },
  },
  { timestamps: true }
);

export const WebsiteVisitorLeadModel = mongoose.model<WebsiteVisitorLeadDocument>(
  'WebsiteVisitorLead',
  WebsiteVisitorLeadSchema
);

