// ==========================================
// BOOKIFY SHARED DOMAIN TYPES
// ==========================================

export type SupportedLanguage = 'en' | 'hi';

export type UserRole = 'SUPER_ADMIN' | 'OPERATIONS' | 'PRICING_OFFICER' | 'CONTENT_EDITOR';

export type Permission =
  | 'pricing.view'
  | 'pricing.calculate'
  | 'pricing.create'
  | 'pricing.update'
  | 'pricing.publish'
  | 'pricing.history.view'
  | 'bookings.view'
  | 'bookings.manage'
  | 'leads.view'
  | 'leads.manage'
  | 'documents.view'
  | 'documents.manage'
  | 'blogs.manage'
  | 'users.manage'
  | 'sheets.sync'
  | 'audit.view';

export interface IUser {
  _id?: string;
  name: string;
  email: string;
  mobile: string;
  role: UserRole;
  permissions: Permission[];
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

// ------------------------------------------
// BOOKING MODULE
// ------------------------------------------

export type BookingStatus =
  | 'PENDING_REVIEW'
  | 'APPROVED'
  | 'PROCESSING'
  | 'DISPATCHED'
  | 'IN_TRANSIT'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'REJECTED'
  | 'CANCELLED';

export type CustomerType = 'INDIVIDUAL' | 'SHOP' | 'ONLINE_SELLER' | 'BUSINESS';

export interface IAddress {
  contactPerson: string;
  mobile: string;
  alternateMobile?: string;
  addressLine1: string;
  addressLine2?: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface IParcelDetails {
  parcelType: 'DOCUMENT' | 'PACKAGE';
  contentsDescription: string;
  actualWeightKg: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  volumetricWeightKg?: number;
  chargeableWeightKg?: number;
  declaredValueInr?: number;
  hasRestrictedItems: boolean;
  termsAccepted: boolean;
}

export interface IBooking {
  _id?: string;
  bookingId: string; // BKF-YYYYMMDD-XXXXXX
  customer: {
    name: string;
    mobile: string;
    email?: string;
    customerType: CustomerType;
  };
  pickupAddress: IAddress & {
    preferredPickupDate?: string;
    preferredTimeSlot?: string;
  };
  receiverAddress: IAddress;
  parcel: IParcelDetails;
  status: BookingStatus;
  statusHistory: Array<{
    status: BookingStatus;
    changedBy?: string;
    notes?: string;
    timestamp: Date;
  }>;
  assignedCarrier?: string;
  carrierTrackingNumber?: string;
  internalNotes?: string;
  estimatedPriceInr?: number;
  finalPriceInr?: number;
  syncedToGoogleSheets: boolean;
  sheetsSyncedAt?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

// ------------------------------------------
// PRICING MODULE (ADMIN ONLY)
// ------------------------------------------

export type WeightUnit = 'KG' | 'GM';
export type RateStatus = 'DRAFT' | 'ACTIVE' | 'EXPIRED';

export interface IPricingRule {
  _id?: string;
  serviceCarrier: string; // e.g. "Express Air", "Surface Cargo"
  originPincodePrefix?: string; // e.g. "313" for Udaipur region
  destinationZone: string; // e.g. "NORTH", "SOUTH", "LOCAL", "SPECIAL"
  minWeightKg: number;
  maxWeightKg: number;
  baseRateInr: number;
  additionalWeightPerKgRateInr: number;
  volumetricDivisor: number; // default 5000
  gstPercentage: number; // e.g. 18
  fuelSurchargePercentage: number;
  docketChargeInr: number;
  transitEstimateDays: string;
  effectiveFrom: Date;
  effectiveUntil?: Date;
  status: RateStatus;
  createdBy?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IPricingCalculateRequest {
  originPincode: string;
  destinationPincode: string;
  actualWeightKg: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  serviceCarrier?: string;
  isCodRequired?: boolean;
}

export interface IPricingCalculateResult {
  actualWeightKg: number;
  volumetricWeightKg: number;
  divisorUsed: number;
  chargeableWeightKg: number;
  appliedRuleId?: string;
  carrierService: string;
  baseRateInr: number;
  additionalWeightChargeInr: number;
  fuelSurchargeInr: number;
  docketChargeInr: number;
  subtotalInr: number;
  gstInr: number;
  totalEstimatedInr: number;
  transitEstimateDays: string;
  effectiveDate: string;
  calculatedAt: string;
}

// ------------------------------------------
// LEADS & CONNECT MODULE
// ------------------------------------------

export type LeadSource = 'CONNECT_FORM' | 'VISITOR_POPUP' | 'BUSINESS_SHIPPING' | 'PHONE_CALL';
export type LeadStatus = 'NEW' | 'CONTACTED' | 'QUALIFIED' | 'CONVERTED' | 'CLOSED';

export interface ILead {
  _id?: string;
  leadId: string;
  name: string;
  mobile: string;
  email?: string;
  customerType: CustomerType;
  monthlyParcelVolume?: string;
  shippingRequirement?: string;
  pickupRequirement?: boolean;
  preferredContactMethod?: 'WHATSAPP' | 'PHONE' | 'EMAIL';
  message?: string;
  source: LeadSource;
  status: LeadStatus;
  contactConsent: boolean;
  syncedToGoogleSheets: boolean;
  assignedTo?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IWebsiteVisitorLead {
  _id?: string;
  name: string;
  mobile: string;
  customerType?: CustomerType;
  shippingRequirement?: string;
  contactConsent: boolean;
  pageVisited: string;
  sessionId?: string;
  createdAt?: Date;
}

// ------------------------------------------
// DOCUMENTS MODULE
// ------------------------------------------

export type DocumentType =
  | 'GST_CERTIFICATE'
  | 'UDYAM_REGISTRATION'
  | 'SAN_CERTIFICATE'
  | 'TRADE_LICENSE'
  | 'CARRIER_AUTHORIZATION';

export interface IBusinessDocument {
  _id?: string;
  documentName: string;
  documentType: DocumentType;
  registrationNumber: string;
  issuingAuthority: string;
  issueDate: Date;
  expiryDate?: Date;
  fileUrl: string;
  fileSize: number;
  mimeType: string;
  isPubliclyVisible: boolean;
  verificationStatus: 'PENDING' | 'VERIFIED' | 'REJECTED';
  verifiedBy?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

// ------------------------------------------
// BLOGS MODULE
// ------------------------------------------

export interface IBlogPost {
  _id?: string;
  titleEn: string;
  titleHi: string;
  slugEn: string;
  slugHi: string;
  featuredImageUrl?: string;
  featuredImageAlt?: string;
  excerptEn: string;
  excerptHi: string;
  contentEn: string;
  contentHi: string;
  author: string;
  category: string;
  tags: string[];
  status: 'DRAFT' | 'PUBLISHED' | 'SCHEDULED';
  publishedAt?: Date;
  seoTitle?: string;
  seoDescription?: string;
  canonicalUrl?: string;
  isIndexable: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

// ------------------------------------------
// GOOGLE SHEETS & SYNC
// ------------------------------------------

export type SyncEntity = 'BOOKING' | 'LEAD' | 'CUSTOMER' | 'VISITOR';
export type SyncStatus = 'PENDING' | 'SUCCESS' | 'FAILED';

export interface IGoogleSheetSyncJob {
  _id?: string;
  entityType: SyncEntity;
  entityId: string;
  targetTab: string;
  status: SyncStatus;
  attemptCount: number;
  lastAttemptAt?: Date;
  errorMessage?: string;
  payload: Record<string, any>;
  createdAt?: Date;
  updatedAt?: Date;
}

// ------------------------------------------
// AUDIT LOGS MODULE
// ------------------------------------------

export interface IAuditLog {
  _id?: string;
  action: string;
  performedBy: string; // User ID or system
  userEmail?: string;
  targetEntity: string;
  targetId?: string;
  changes?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  timestamp: Date;
}

