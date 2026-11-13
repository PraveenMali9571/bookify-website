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

