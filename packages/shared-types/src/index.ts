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

export interface IShipmentBilling {
  paymentMode: 'PREPAID' | 'COD';
  codAmount?: number;
  invoiceNumber?: string;
  ewayBillNumber?: string;
  boxesCount?: number;
  declaredValue: number;
}

export type HandlingInstruction = 'FRAGILE' | 'KEEP_DRY' | 'THIS_SIDE_UP' | 'DO_NOT_BEND';

export interface ICustomField {
  key: string;
  label: string;
  fieldType: 'TEXT' | 'NUMBER' | 'DATE';
  value: string;
}

export interface IBusinessBranding {
  businessName?: string;
  businessLogoUrl?: string;
}

export interface IBooking {
  _id?: string;
  bookingId: string; // Unified CUSTOMER_CODE-DDMMYY-SERIAL (or legacy BKF-YYYYMMDD-XXXXXX)
  bookingIdFormatVersion?: 'LEGACY_BKF' | 'UNIFIED_V1';
  customerId?: string; // Reference to Customer _id
  customerCustomId?: string; // e.g. BK-CUS-000001
  customerCode?: string; // Permanent customer code snapshot (e.g. CHETAN, CHETAN-A1)
  dailySerial?: number; // Sequential serial number for the day (e.g. 1, 2, 3)
  dateKey?: string; // IST Date key (YYYY-MM-DD in Asia/Kolkata)
  idempotencyKey?: string;
  senderBusiness?: IBusinessBranding;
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
  shipmentBilling?: IShipmentBilling;
  handlingInstructions?: HandlingInstruction[];
  customFields?: ICustomField[];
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
  pickup?: IBookingPickup;
  payment?: IBookingPayment;
  pdfStatus?: 'PENDING' | 'READY' | 'FAILED';
  pdfUrl?: string;
  pdfError?: string;
  pdfGeneratedAt?: Date;
  pdfLayoutVersion?: number;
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

// ------------------------------------------
// CUSTOMER PORTAL MODULE
// ------------------------------------------

export type CustomerAccountStatus = 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';

export interface ICustomerAddress {
  addressLine1: string;
  addressLine2?: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface ICustomer {
  _id?: string;
  customerId?: string; // e.g. "BK-CUS-000001"
  customerCode?: string; // Permanent human-readable code e.g. "CHETAN", "CHETAN-A1"
  normalizedFirstName?: string; // Normalized first name group e.g. "CHETAN"
  loginId?: string; // Human-readable login alias e.g. "CHETAN-000001"
  identityVersion?: number;
  fullName: string;
  mobile: string;
  email?: string;
  dob?: Date;
  businessName?: string;
  businessLogoUrl?: string;
  registeredAddress: ICustomerAddress;
  status: CustomerAccountStatus;
  passwordHash?: string;
  tokenVersion?: number;
  approvedBy?: string;
  approvedAt?: Date;
  rejectionReason?: string;
  suspendedAt?: Date;
  suspensionReason?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IDailyCounter {
  _id?: string;
  scope: string; // "CUSTOMER_DAILY_REGISTER" | "GLOBAL_CUSTOMER_ID"
  dateKey: string; // "YYYY-MM-DD" in Asia/Kolkata or "ALL_TIME"
  ownerKey: string; // "CUSTOMER:<customerId>" or "GLOBAL"
  seq: number;
  updatedAt?: Date;
}

export type NotificationType =
  | 'NEW_REGISTRATION'
  | 'ACCOUNT_APPROVED'
  | 'ACCOUNT_REJECTED'
  | 'ACCOUNT_SUSPENDED'
  | 'BOOKING_CREATED'
  | 'PAYMENT_RECEIVED';

export interface INotification {
  _id?: string;
  recipientRole: 'ADMIN' | 'CUSTOMER';
  recipientId?: string;
  type: NotificationType;
  title: string;
  message: string;
  relatedEntity: 'Customer' | 'Booking';
  relatedId: string;
  eventKey?: string;
  metadata?: Record<string, any>;
  isRead: boolean;
  createdAt?: Date;
}

// ------------------------------------------
// ADMIN CUSTOMER-CENTRIC BOOKING MODULE
// ------------------------------------------

export type PickupStatus = 'PENDING' | 'COMPLETED';
export type PickupDisplayStatus = PickupStatus | 'UNKNOWN';
export type PaymentStatus = 'PENDING' | 'COMPLETED';
export type PaymentDisplayStatus = PaymentStatus | 'UNKNOWN';
export type PaymentRecordMode = 'CASH' | 'UPI' | 'BANK_TRANSFER' | 'COD' | 'PREPAID' | 'OTHER';

export interface IBookingPickup {
  status: PickupStatus;
  completedAt?: Date | string;
  recordedBy?: string;
  recordedAt?: Date | string;
  notes?: string;
  correctionReason?: string;
}

export interface IBookingPayment {
  status: PaymentStatus;
  amountInr?: number;
  completedAt?: Date | string;
  reference?: string;
  mode?: PaymentRecordMode;
  recordedBy?: string;
  recordedAt?: Date | string;
  notes?: string;
  correctionReason?: string;
}

export interface ICustomFieldDefinition {
  _id?: string;
  key: string;
  label: string;
  fieldType: 'TEXT' | 'NUMBER' | 'DATE';
  required: boolean;
  sortOrder: number;
  isActive: boolean;
  showInExport: boolean;
  exportHeader?: string;
  createdBy?: string;
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export type CustomerPriorityGroup = 'P1' | 'P2' | 'P3' | 'P4' | 'P5';

export interface IAdminCustomerBookingSummary {
  _id: string;
  customerId?: string;
  customerCode?: string;
  loginId?: string;
  fullName: string;
  mobile: string;
  status: CustomerAccountStatus;
  createdAt: string;
  priorityGroup: CustomerPriorityGroup;
  todayBookingsCount: number;
  todayParcelsCount: number;
  pendingPickupCount: number;
  unknownPickupCount: number;
  pendingPaymentCount: number;
  unknownPaymentCount: number;
  knownOutstandingAmountInr: number;
  missingChargeCount: number;
  totalBookingsCount: number;
  totalParcelsCount: number;
  latestBookingAt?: string | null;
  earliestPendingPickupDate?: string | null;
}

export interface IAdminCalendarDaySummary {
  dateKey: string;
  bookingCount: number;
  parcelCount: number;
  pendingPickupCount: number;
  completedPickupCount: number;
  unknownPickupCount: number;
  pendingPaymentCount: number;
  paidCount: number;
  unknownPaymentCount: number;
  knownTotalChargeInr: number;
  knownPaidAmountInr: number;
  knownOutstandingAmountInr: number;
  missingChargeCount: number;
}

export interface IAdminDailyKpiSummary {
  totalBookings: number;
  totalParcels: number;
  knownTotalChargesInr: number;
  recordedAmountReceivedInr: number;
  knownOutstandingAmountInr: number;
  pendingPickups: number;
  completedPickups: number;
  unknownPickups: number;
  paidBookings: number;
  pendingPaymentBookings: number;
  unknownPaymentBookings: number;
  missingChargeRecords: number;
  cancelledOrRejectedCount: number;
}

export interface IAdminBookingUpdatedEvent {
  eventId: string;
  action: 'CREATED' | 'STATUS_UPDATED' | 'DETAILS_UPDATED' | 'PICKUP_UPDATED' | 'PAYMENT_UPDATED' | 'BULK_UPDATED';
  bookingId: string;
  customerId?: string;
  dateKey?: string;
  status?: BookingStatus;
  pickupStatus?: PickupStatus;
  paymentStatus?: PaymentStatus;
  updatedAt: string;
}



