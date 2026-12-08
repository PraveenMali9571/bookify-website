import { z } from 'zod';

// Mobile Number Regex for Indian 10-digit mobile numbers
export const IndianMobileRegex = /^[6-9]\d{9}$/;
export const IndianPincodeRegex = /^[1-9][0-9]{5}$/;

export const CustomerTypeEnum = z.enum(['INDIVIDUAL', 'SHOP', 'ONLINE_SELLER', 'BUSINESS']);

export const AddressSchema = z.object({
  contactPerson: z.string().min(2, 'Contact person name must be at least 2 characters'),
  mobile: z.string().regex(IndianMobileRegex, 'Please enter a valid 10-digit Indian mobile number'),
  alternateMobile: z.string().regex(IndianMobileRegex, 'Invalid alternate mobile number').optional().or(z.literal('')),
  addressLine1: z.string().min(5, 'Address line 1 must be at least 5 characters'),
  addressLine2: z.string().optional(),
  landmark: z.string().optional(),
  city: z.string().min(2, 'City must be at least 2 characters'),
  state: z.string().min(2, 'State must be at least 2 characters'),
  pincode: z.string().regex(IndianPincodeRegex, 'Please enter a valid 6-digit PIN code'),
});

export const ParcelDetailsSchema = z.object({
  parcelType: z.enum(['DOCUMENT', 'PACKAGE']),
  contentsDescription: z.string().min(3, 'Please describe parcel contents clearly'),
  actualWeightKg: z.number().positive('Actual weight must be greater than 0 kg').max(100, 'Weight exceeds single parcel limit (100 kg)'),
  lengthCm: z.number().positive('Length must be greater than 0 cm'),
  widthCm: z.number().positive('Width must be greater than 0 cm'),
  heightCm: z.number().positive('Height must be greater than 0 cm'),
  declaredValueInr: z.number().nonnegative().optional(),
  hasRestrictedItems: z.literal(false, {
    errorMap: () => ({ message: 'Restricted items are not permitted. You must declare no restricted items.' }),
  }),
  termsAccepted: z.literal(true, {
    errorMap: () => ({ message: 'You must accept the terms and conditions' }),
  }),
});

export const CreateBookingRequestSchema = z.object({
  customer: z.object({
    name: z.string().min(2, 'Customer name must be at least 2 characters'),
    mobile: z.string().regex(IndianMobileRegex, 'Please enter a valid 10-digit mobile number'),
    email: z.string().email('Invalid email address').optional().or(z.literal('')),
    customerType: CustomerTypeEnum.default('INDIVIDUAL'),
  }),
  pickupAddress: AddressSchema.extend({
    preferredPickupDate: z.string().optional(),
    preferredTimeSlot: z.string().optional(),
  }),
  receiverAddress: AddressSchema,
  parcel: ParcelDetailsSchema,
});

export const CreateLeadRequestSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  mobile: z.string().regex(IndianMobileRegex, 'Please enter a valid 10-digit mobile number'),
  email: z.string().email('Invalid email address').optional().or(z.literal('')),
  customerType: CustomerTypeEnum.default('INDIVIDUAL'),
  monthlyParcelVolume: z.string().optional(),
  shippingRequirement: z.string().min(5, 'Please provide details of your shipping requirement'),
  pickupRequirement: z.boolean().default(true),
  preferredContactMethod: z.enum(['WHATSAPP', 'PHONE', 'EMAIL']).default('WHATSAPP'),
  message: z.string().optional(),
  contactConsent: z.literal(true, {
    errorMap: () => ({ message: 'Consent is required to contact you' }),
  }),
});

export const VisitorLeadRequestSchema = z.object({
  name: z.string().min(2, 'Name is required'),
  mobile: z.string().regex(IndianMobileRegex, 'Please enter a valid 10-digit mobile number'),
  customerType: CustomerTypeEnum.optional(),
  shippingRequirement: z.string().optional(),
  contactConsent: z.literal(true, {
    errorMap: () => ({ message: 'Consent to contact is required' }),
  }),
  pageVisited: z.string().default('/'),
});

// Admin-only pricing calculation validation schema
export const PricingCalculateRequestSchema = z.object({
  originPincode: z.string().regex(IndianPincodeRegex, 'Invalid 6-digit origin PIN code'),
  destinationPincode: z.string().regex(IndianPincodeRegex, 'Invalid 6-digit destination PIN code'),
  actualWeightKg: z.number().positive('Actual weight must be greater than 0 kg'),
  lengthCm: z.number().positive('Length must be greater than 0 cm'),
  widthCm: z.number().positive('Width must be greater than 0 cm'),
  heightCm: z.number().positive('Height must be greater than 0 cm'),
  serviceCarrier: z.string().optional(),
  isCodRequired: z.boolean().optional(),
});

export const CreatePricingRuleSchema = z.object({
  serviceCarrier: z.string().min(2, 'Carrier service name required'),
  originPincodePrefix: z.string().optional(),
  destinationZone: z.string().min(2, 'Destination zone required'),
  minWeightKg: z.number().nonnegative(),
  maxWeightKg: z.number().positive(),
  baseRateInr: z.number().positive('Base rate must be greater than 0'),
  additionalWeightPerKgRateInr: z.number().nonnegative(),
  volumetricDivisor: z.number().positive().default(5000),
  gstPercentage: z.number().nonnegative().default(18),
  fuelSurchargePercentage: z.number().nonnegative().default(0),
  docketChargeInr: z.number().nonnegative().default(0),
  transitEstimateDays: z.string().default('2-4 Days'),
  effectiveFrom: z.string().or(z.date()),
  effectiveUntil: z.string().or(z.date()).optional(),
  status: z.enum(['DRAFT', 'ACTIVE', 'EXPIRED']).default('ACTIVE'),
});

export const LoginRequestSchema = z.object({
  email: z.string().email('Please enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters long'),
});

// ==========================================
// CUSTOMER PORTAL VALIDATION SCHEMAS
// ==========================================

export const CustomerRegistrationSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(100, 'Full name exceeds 100 characters'),
  mobile: z.string().trim().regex(IndianMobileRegex, 'Please enter a valid 10-digit Indian mobile number (e.g. 9876543210)'),
  email: z.string().trim().email('Invalid email address').optional().or(z.literal('')),
  dob: z
    .string()
    .optional()
    .refine(
      (val) => {
        if (!val) return true;
        const d = new Date(val);
        return !isNaN(d.getTime()) && d <= new Date();
      },
      { message: 'Date of birth must be a valid date and cannot be in the future' }
    ),
  businessName: z.string().trim().max(120, 'Business name cannot exceed 120 characters').optional().or(z.literal('')),
  businessLogoData: z
    .object({
      fileName: z.string().trim().min(1).max(120),
      mimeType: z.enum(['image/png', 'image/jpeg', 'image/webp']),
      dataBase64: z.string().min(1).max(3_000_000),
    })
    .optional(),
  addressLine1: z.string().trim().min(5, 'Address line 1 must be at least 5 characters').max(200),
  addressLine2: z.string().trim().max(200).optional().or(z.literal('')),
  landmark: z.string().trim().max(100).optional().or(z.literal('')),
  city: z.string().trim().min(2, 'City must be at least 2 characters').max(50),
  state: z.string().trim().min(2, 'State must be at least 2 characters').max(50),
  pincode: z.string().trim().regex(IndianPincodeRegex, 'Please enter a valid 6-digit Indian PIN code'),
});

export const CustomerLoginSchema = z.object({
  identifier: z.string().trim().min(3, 'Login ID, Customer ID, or Mobile number required'),
  password: z.string().min(1, 'Password is required'),
});

export const PasswordSetupSchema = z
  .object({
    token: z.string().min(16, 'Invalid or expired setup token'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters long')
      .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
      .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
      .regex(/[0-9]/, 'Password must contain at least one number')
      .regex(/[^A-Za-z0-9]/, 'Password must contain at least one special character'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const AdminCustomerRejectionSchema = z.object({
  reason: z.string().trim().min(3, 'Rejection reason must be at least 3 characters long'),
});

export const AdminCustomerSuspendSchema = z.object({
  reason: z.string().trim().min(3, 'Suspension reason must be at least 3 characters long'),
});

const ReservedCustomFieldKeys = new Set([
  'id',
  '_id',
  'status',
  'bookingid',
  'customerid',
  'dailyserial',
  'datekey',
  'createdat',
  'updatedat',
]);

export const CustomerAddressUpdateSchema = z.object({
  addressLine1: z.string().trim().min(5, 'Address line 1 must be at least 5 characters').max(200),
  addressLine2: z.string().trim().max(200).optional().or(z.literal('')),
  landmark: z.string().trim().max(100).optional().or(z.literal('')),
  city: z.string().trim().min(2, 'City must be at least 2 characters').max(50),
  state: z.string().trim().min(2, 'State must be at least 2 characters').max(50),
  pincode: z.string().trim().regex(IndianPincodeRegex, 'Please enter a valid 6-digit Indian PIN code'),
});

export const CustomerBusinessProfileSchema = z.object({
  businessName: z.string().trim().max(120, 'Business name cannot exceed 120 characters').optional().or(z.literal('')),
  businessLogoUrl: z.string().trim().max(500).optional().or(z.literal('')),
  clearLogo: z.boolean().optional(),
});

export const BusinessLogoUploadSchema = z.object({
  fileName: z.string().trim().min(1, 'File name is required').max(120),
  mimeType: z.enum(['image/png', 'image/jpeg', 'image/webp'], {
    errorMap: () => ({ message: 'Only PNG, JPEG, and WEBP images are supported' }),
  }),
  dataBase64: z.string().min(1, 'Image data is required').max(3_000_000, 'Image exceeds 2 MB limit'),
});

export const CustomFieldSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1, 'Field key required')
    .max(50, 'Field key max 50 characters')
    .regex(/^[a-zA-Z0-9_-]+$/, 'Field key must be alphanumeric with dashes or underscores')
    .refine((k) => !ReservedCustomFieldKeys.has(k.toLowerCase()), {
      message: 'Field name is reserved by the system',
    }),
  label: z.string().trim().min(1, 'Field label required').max(50, 'Field label max 50 characters'),
  fieldType: z.enum(['TEXT', 'NUMBER', 'DATE']).default('TEXT'),
  value: z.string().trim().max(20, 'Field value cannot exceed 20 characters'),
});

export const CustomerParcelBookingSchema = z
  .object({
    senderBusiness: z
      .object({
        businessName: z.string().trim().max(120, 'Business name cannot exceed 120 characters').optional().or(z.literal('')),
        businessLogoUrl: z.string().trim().max(500).optional().or(z.literal('')),
      })
      .optional(),
    sender: z.object({
      name: z.string().trim().min(2, 'Sender name required'),
      mobile: z.string().trim().regex(IndianMobileRegex, 'Valid 10-digit sender mobile required'),
      alternateMobile: z.string().trim().regex(IndianMobileRegex, 'Invalid alternate mobile').optional().or(z.literal('')),
      addressLine1: z.string().trim().min(5, 'Sender address line 1 required'),
      addressLine2: z.string().trim().optional().or(z.literal('')),
      landmark: z.string().trim().optional().or(z.literal('')),
      city: z.string().trim().min(2, 'Sender city required'),
      state: z.string().trim().min(2, 'Sender state required'),
      pincode: z.string().trim().regex(IndianPincodeRegex, 'Valid 6-digit sender PIN required'),
    }),
    recipient: z.object({
      name: z.string().trim().min(2, 'Recipient name required'),
      mobile: z.string().trim().regex(IndianMobileRegex, 'Valid 10-digit recipient mobile required'),
      alternateMobile: z.string().trim().regex(IndianMobileRegex, 'Invalid alternate mobile').optional().or(z.literal('')),
      addressLine1: z.string().trim().min(5, 'Recipient address line 1 required'),
      addressLine2: z.string().trim().optional().or(z.literal('')),
      landmark: z.string().trim().optional().or(z.literal('')),
      city: z.string().trim().min(2, 'Recipient city required'),
      state: z.string().trim().min(2, 'Recipient state required'),
      pincode: z.string().trim().regex(IndianPincodeRegex, 'Valid 6-digit recipient PIN required'),
      deliveryInstructions: z.string().trim().max(300).optional().or(z.literal('')),
    }),
    shipment: z.object({
      parcelType: z.enum(['DOCUMENT', 'PACKAGE']),
      contentsDescription: z.string().trim().min(3, 'Clear contents description required'),
      actualWeightKg: z.number().positive('Actual weight must be > 0 kg').max(100, 'Max weight 100 kg'),
      lengthCm: z.number().positive('Length must be > 0 cm'),
      widthCm: z.number().positive('Width must be > 0 cm'),
      heightCm: z.number().positive('Height must be > 0 cm'),
      boxesCount: z.number().int().positive().default(1),
      declaredValue: z.number().nonnegative('Declared value must be non-negative'),
    }),
    billing: z.object({
      paymentMode: z.enum(['PREPAID', 'COD']),
      codAmount: z.number().nonnegative().optional(),
      invoiceNumber: z.string().trim().max(50).optional().or(z.literal('')),
      ewayBillNumber: z.string().trim().max(50).optional().or(z.literal('')),
    }),
    handlingInstructions: z
      .array(z.enum(['FRAGILE', 'KEEP_DRY', 'THIS_SIDE_UP', 'DO_NOT_BEND']))
      .optional()
      .default([]),
    customFields: z
      .array(CustomFieldSchema)
      .max(20, 'A maximum of 20 custom fields are allowed')
      .optional()
      .default([])
      .refine(
        (fields) => new Set(fields.map((f) => f.key.toLowerCase())).size === fields.length,
        { message: 'Duplicate custom field names are not permitted' }
      ),
    idempotencyKey: z.string().trim().optional(),
  })
  .refine(
    (data) => {
      if (data.billing.paymentMode === 'COD') {
        return typeof data.billing.codAmount === 'number' && data.billing.codAmount > 0;
      }
      return true;
    },
    {
      message: 'COD amount must be greater than 0 when payment mode is COD',
      path: ['billing', 'codAmount'],
    }
  );

// ==========================================
// ADMIN CUSTOMER-CENTRIC BOOKING SCHEMAS
// ==========================================

export const BookingStatusEnum = z.enum([
  'PENDING_REVIEW',
  'APPROVED',
  'PROCESSING',
  'DISPATCHED',
  'IN_TRANSIT',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'REJECTED',
  'CANCELLED',
]);

export const PickupStatusEnum = z.enum(['PENDING', 'COMPLETED']);
export const PaymentStatusEnum = z.enum(['PENDING', 'COMPLETED']);
export const PaymentRecordModeEnum = z.enum([
  'CASH',
  'UPI',
  'BANK_TRANSFER',
  'COD',
  'PREPAID',
  'OTHER',
]);

export const IstDateKeyRegex = /^\d{4}-\d{2}-\d{2}$/;
export const MonthKeyRegex = /^\d{4}-\d{2}$/;

export const AdminUpdateBookingStatusSchema = z.object({
  status: BookingStatusEnum,
  notes: z.string().trim().max(500).optional(),
  assignedCarrier: z.string().trim().max(120).optional(),
  carrierTrackingNumber: z.string().trim().max(120).optional(),
  finalPriceInr: z.number().finite().nonnegative().optional(),
});

export const AdminUpdateBookingDetailsSchema = z.object({
  pickupAddress: AddressSchema.extend({
    preferredPickupDate: z.string().trim().max(40).optional(),
    preferredTimeSlot: z.string().trim().max(300).optional(),
  }).optional(),
  receiverAddress: AddressSchema.extend({
    preferredTimeSlot: z.string().trim().max(300).optional(),
  }).optional(),
  parcel: z
    .object({
      parcelType: z.enum(['DOCUMENT', 'PACKAGE']),
      contentsDescription: z.string().trim().min(3).max(500),
      actualWeightKg: z.number().finite().positive().max(100),
      lengthCm: z.number().finite().positive(),
      widthCm: z.number().finite().positive(),
      heightCm: z.number().finite().positive(),
      declaredValueInr: z.number().finite().nonnegative().optional(),
    })
    .optional(),
  shipmentBilling: z
    .object({
      paymentMode: z.enum(['PREPAID', 'COD']),
      codAmount: z.number().finite().nonnegative().optional(),
      invoiceNumber: z.string().trim().max(50).optional().or(z.literal('')),
      ewayBillNumber: z.string().trim().max(50).optional().or(z.literal('')),
      boxesCount: z.number().int().positive().max(999).optional(),
      declaredValue: z.number().finite().nonnegative().optional(),
    })
    .optional(),
  handlingInstructions: z
    .array(z.enum(['FRAGILE', 'KEEP_DRY', 'THIS_SIDE_UP', 'DO_NOT_BEND']))
    .optional(),
  customFields: z
    .array(CustomFieldSchema)
    .max(20)
    .optional()
    .refine((fields) => !fields || new Set(fields.map((f) => f.key.toLowerCase())).size === fields.length, {
      message: 'Duplicate custom field names are not permitted',
    }),
  assignedCarrier: z.string().trim().max(120).optional(),
  carrierTrackingNumber: z.string().trim().max(120).optional(),
  internalNotes: z.string().trim().max(1000).optional(),
  estimatedPriceInr: z.number().finite().nonnegative().optional(),
  finalPriceInr: z.number().finite().nonnegative().optional(),
  expectedUpdatedAt: z.string().optional(),
});

export const AdminUpdatePickupSchema = z.object({
  status: PickupStatusEnum,
  completedAt: z.string().optional(),
  notes: z.string().trim().max(500).optional(),
  correctionReason: z.string().trim().min(3).max(500).optional(),
});

export const AdminUpdatePaymentSchema = z.object({
  status: PaymentStatusEnum,
  amountInr: z.number().finite().nonnegative().optional(),
  completedAt: z.string().optional(),
  reference: z.string().trim().max(120).optional(),
  mode: PaymentRecordModeEnum.optional(),
  notes: z.string().trim().max(500).optional(),
  correctionReason: z.string().trim().min(3).max(500).optional(),
});

export const AdminBulkBookingUpdateSchema = z
  .object({
    bookingIds: z.array(z.string().trim().min(1)).min(1).max(100),
    action: z.enum(['STATUS', 'PICKUP']),
    status: BookingStatusEnum.optional(),
    pickupStatus: PickupStatusEnum.optional(),
    completedAt: z.string().optional(),
    notes: z.string().trim().max(500).optional(),
    assignedCarrier: z.string().trim().max(120).optional(),
  })
  .refine(
    (data) => {
      if (data.action === 'STATUS') return Boolean(data.status);
      if (data.action === 'PICKUP') return Boolean(data.pickupStatus);
      return false;
    },
    { message: 'Action payload must match the selected bulk action' }
  );

export const CustomFieldDefinitionSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1, 'Field key required')
    .max(50, 'Field key max 50 characters')
    .regex(/^[a-zA-Z0-9_-]+$/, 'Field key must be alphanumeric with dashes or underscores')
    .refine((k) => !ReservedCustomFieldKeys.has(k.toLowerCase()), {
      message: 'Field name is reserved by the system',
    }),
  label: z.string().trim().min(1).max(50),
  fieldType: z.enum(['TEXT', 'NUMBER', 'DATE']).default('TEXT'),
  required: z.boolean().default(false),
  sortOrder: z.number().int().min(0).max(999).default(0),
  isActive: z.boolean().default(true),
  showInExport: z.boolean().default(true),
  exportHeader: z.string().trim().max(60).optional().or(z.literal('')),
});

export const AdminCustomFieldDefinitionUpdateSchema = CustomFieldDefinitionSchema.partial().omit({
  key: true,
});

// =========================================================================
// INDIA POST INTEGRATION VALIDATION SCHEMAS
// =========================================================================

export const IndiaPostRetailServiceSchema = z.enum([
  'DOMESTIC_LETTER',
  'DOMESTIC_PARCEL',
  'SPEED_POST',
]);

export const IndiaPostRetailTariffRequestSchema = z.object({
  service: IndiaPostRetailServiceSchema,
  weightGrams: z
    .number()
    .int('Weight must be a whole number in grams')
    .min(1, 'Weight must be at least 1 gram')
    .max(35000, 'Weight cannot exceed 35,000 grams'),
  sourcePincode: z.string().trim().regex(IndianPincodeRegex, 'Valid 6-digit source PIN required'),
  destinationPincode: z
    .string()
    .trim()
    .regex(IndianPincodeRegex, 'Valid 6-digit destination PIN required'),
  lengthCm: z.number().min(0).max(150).optional(),
  widthCm: z.number().min(0).max(150).optional(),
  heightCm: z.number().min(0).max(150).optional(),
  insuranceValue: z.number().min(0).max(1000000).optional(),
  pod: z.boolean().optional(),
});

export const IndiaPostBusinessTariffRequestSchema = z.object({
  service: z.literal('BUSINESS_PARCEL').default('BUSINESS_PARCEL'),
  weightGrams: z
    .number()
    .int('Weight must be a whole number in grams')
    .min(1, 'Weight must be at least 1 gram')
    .max(35000, 'Weight cannot exceed 35,000 grams'),
  sourcePincode: z.string().trim().regex(IndianPincodeRegex, 'Valid 6-digit source PIN required'),
  destinationPincode: z
    .string()
    .trim()
    .regex(IndianPincodeRegex, 'Valid 6-digit destination PIN required'),
  lengthCm: z.number().min(0).max(150).optional(),
  widthCm: z.number().min(0).max(150).optional(),
  heightCm: z.number().min(0).max(150).optional(),
  insuranceValue: z.number().min(0).max(1000000).optional(),
});

export const IndiaPostBulkTrackingRequestSchema = z.object({
  articles: z
    .array(z.string().trim().min(1))
    .min(1, 'At least 1 consignment number is required')
    .max(500, 'Maximum 500 consignment numbers allowed per request'),
});



