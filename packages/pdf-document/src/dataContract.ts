import type { IBooking, ICustomField, HandlingInstruction } from '@bookify/shared-types';

export type CustomFieldSection = 1 | 2 | 3 | 4 | 0;

export interface SafeCustomFieldItem {
  key: string;
  label: string;
  fieldType: ICustomField['fieldType'];
  value: string;
  section: CustomFieldSection;
}

export interface SafeAddressSlipData {
  contactPerson: string;
  mobile: string;
  alternateMobile?: string;
  addressLine1: string;
  addressLine2?: string;
  landmark?: string;
  city: string;
  state: string;
  pincode: string;
  preferredTimeSlot?: string;
}

export interface CustomerSafeSlipData {
  bookingId: string;
  dateKey?: string;
  createdAtIso?: string;
  customerCustomId?: string;
  senderBusiness?: {
    businessName?: string;
    businessLogoUrl?: string;
  };
  pickupAddress: SafeAddressSlipData;
  receiverAddress: SafeAddressSlipData;
  parcel: {
    parcelType: 'DOCUMENT' | 'PACKAGE';
    contentsDescription: string;
    actualWeightKg: number;
    lengthCm: number;
    widthCm: number;
    heightCm: number;
    volumetricWeightKg?: number;
    chargeableWeightKg?: number;
    declaredValueInr?: number;
  };
  shipmentBilling?: {
    paymentMode: 'PREPAID' | 'COD';
    codAmount?: number;
    invoiceNumber?: string;
    ewayBillNumber?: string;
    boxesCount?: number;
    declaredValue: number;
  };
  handlingInstructions: HandlingInstruction[];
  customFields: SafeCustomFieldItem[];
}

export function isDisplayableValue(val: unknown): boolean {
  if (val === null || val === undefined) return false;
  if (typeof val === 'string') return val.trim().length > 0;
  if (Array.isArray(val)) return val.length > 0;
  if (typeof val === 'object') return Object.keys(val).length > 0;
  return true; // Preserves 0 and false
}

export function formatDisplayValue(val: unknown): string {
  if (typeof val === 'boolean') return val ? 'Yes' : 'No';
  return String(val ?? '');
}

export function resolveCustomFieldSection(input?: string | { key?: string }): CustomFieldSection {
  const rawKey = typeof input === 'string' ? input : input?.key;
  const match = String(rawKey || '').match(/^sec([1-4])_/);
  if (match) return parseInt(match[1], 10) as 1 | 2 | 3 | 4;
  return 0;
}

function cleanOptionalString(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/**
 * Explicit customer-safe allowlist mapper.
 * Strips internalNotes, secrets, tokens, admin-only fields, and presentation-excluded fields
 * (AWB, dailySerial, status, GSTIN, signature).
 */
export function toCustomerSafeSlipData(booking: Partial<IBooking> | Record<string, any>): CustomerSafeSlipData {
  const rawPickup = booking.pickupAddress || ({} as any);
  const rawReceiver = booking.receiverAddress || ({} as any);
  const rawParcel = booking.parcel || ({} as any);
  const rawBilling = booking.shipmentBilling;

  const bizName = cleanOptionalString(booking.senderBusiness?.businessName);
  const bizLogo = cleanOptionalString(booking.senderBusiness?.businessLogoUrl);

  const rawCustom: any[] = Array.isArray(booking.customFields) ? booking.customFields : [];
  const customFields: SafeCustomFieldItem[] = rawCustom
    .filter((cf) => isDisplayableValue(cf?.label) && isDisplayableValue(cf?.value))
    .map((cf) => ({
      key: String(cf.key || ''),
      label: String(cf.label).trim(),
      fieldType: cf.fieldType === 'NUMBER' || cf.fieldType === 'DATE' ? cf.fieldType : 'TEXT',
      value: String(cf.value).trim(),
      section: resolveCustomFieldSection(cf.key),
    }));

  const handlingInstructions: HandlingInstruction[] = Array.isArray(booking.handlingInstructions)
    ? booking.handlingInstructions.filter((h: any) => isDisplayableValue(h))
    : [];

  let createdAtIso: string | undefined;
  if (booking.createdAt) {
    const d = new Date(booking.createdAt as any);
    if (!isNaN(d.getTime())) createdAtIso = d.toISOString();
  }

  return {
    bookingId: String(booking.bookingId || ''),
    dateKey: cleanOptionalString(booking.dateKey),
    createdAtIso,
    customerCustomId: cleanOptionalString(booking.customerCustomId),
    senderBusiness:
      bizName || bizLogo
        ? {
            businessName: bizName,
            businessLogoUrl: bizLogo,
          }
        : undefined,
    pickupAddress: {
      contactPerson: String(rawPickup.contactPerson || '').trim(),
      mobile: String(rawPickup.mobile || '').trim(),
      alternateMobile: cleanOptionalString(rawPickup.alternateMobile),
      addressLine1: String(rawPickup.addressLine1 || '').trim(),
      addressLine2: cleanOptionalString(rawPickup.addressLine2),
      landmark: cleanOptionalString(rawPickup.landmark),
      city: String(rawPickup.city || '').trim(),
      state: String(rawPickup.state || '').trim(),
      pincode: String(rawPickup.pincode || '').trim(),
    },
    receiverAddress: {
      contactPerson: String(rawReceiver.contactPerson || '').trim(),
      mobile: String(rawReceiver.mobile || '').trim(),
      alternateMobile: cleanOptionalString(rawReceiver.alternateMobile),
      addressLine1: String(rawReceiver.addressLine1 || '').trim(),
      addressLine2: cleanOptionalString(rawReceiver.addressLine2),
      landmark: cleanOptionalString(rawReceiver.landmark),
      city: String(rawReceiver.city || '').trim(),
      state: String(rawReceiver.state || '').trim(),
      pincode: String(rawReceiver.pincode || '').trim(),
      preferredTimeSlot: cleanOptionalString(rawReceiver.preferredTimeSlot),
    },
    parcel: {
      parcelType: rawParcel.parcelType === 'DOCUMENT' ? 'DOCUMENT' : 'PACKAGE',
      contentsDescription: String(rawParcel.contentsDescription || '').trim(),
      actualWeightKg: Number(rawParcel.actualWeightKg ?? 0),
      lengthCm: Number(rawParcel.lengthCm ?? 0),
      widthCm: Number(rawParcel.widthCm ?? 0),
      heightCm: Number(rawParcel.heightCm ?? 0),
      volumetricWeightKg:
        typeof rawParcel.volumetricWeightKg === 'number' ? rawParcel.volumetricWeightKg : undefined,
      chargeableWeightKg:
        typeof rawParcel.chargeableWeightKg === 'number' ? rawParcel.chargeableWeightKg : undefined,
      declaredValueInr:
        typeof rawParcel.declaredValueInr === 'number' ? rawParcel.declaredValueInr : undefined,
    },
    shipmentBilling: rawBilling
      ? {
          paymentMode: rawBilling.paymentMode === 'COD' ? 'COD' : 'PREPAID',
          codAmount: typeof rawBilling.codAmount === 'number' ? rawBilling.codAmount : undefined,
          invoiceNumber: cleanOptionalString(rawBilling.invoiceNumber),
          ewayBillNumber: cleanOptionalString(rawBilling.ewayBillNumber),
          boxesCount: typeof rawBilling.boxesCount === 'number' ? rawBilling.boxesCount : undefined,
          declaredValue: Number(rawBilling.declaredValue ?? rawParcel.declaredValueInr ?? 0),
        }
      : undefined,
    handlingInstructions,
    customFields,
  };
}

export function formatBookingIstDateTime(slip: Pick<CustomerSafeSlipData, 'dateKey' | 'createdAtIso'>): {
  day: string;
  date: string;
  time: string;
  dateTime: string;
} {
  const raw = slip.createdAtIso ? new Date(slip.createdAtIso) : null;
  const validDate = raw && !isNaN(raw.getTime()) ? raw : null;

  const day = validDate
    ? new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', weekday: 'short' }).format(validDate)
    : '';

  const date = slip.dateKey
    ? slip.dateKey
    : validDate
      ? new Intl.DateTimeFormat('en-CA', {
          timeZone: 'Asia/Kolkata',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }).format(validDate)
      : '';

  const time = validDate
    ? new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }).format(validDate)
    : '';

  return {
    day,
    date,
    time,
    dateTime: [date, time ? `${time} IST` : ''].filter(Boolean).join(' · '),
  };
}

export interface ShipmentSpecRow {
  label: string;
  value: string;
}

export function formatSentenceCaseEnum(val: unknown): string {
  const s = formatDisplayValue(val).trim();
  if (!s) return '';
  if (s.toUpperCase() === 'COD') return 'COD';
  if (/^[A-Z0-9_ -]+$/.test(s)) {
    const clean = s.replace(/_/g, ' ').toLowerCase();
    return clean.charAt(0).toUpperCase() + clean.slice(1);
  }
  return s;
}

export function buildShipmentSpecRows(slip: CustomerSafeSlipData, isHi = false): ShipmentSpecRow[] {
  const rows: ShipmentSpecRow[] = [];
  const { parcel, shipmentBilling: billing, customFields } = slip;

  if (isDisplayableValue(parcel.parcelType)) {
    rows.push({ label: isHi ? 'श्रेणी' : 'Type', value: formatSentenceCaseEnum(parcel.parcelType) });
  }
  if (isDisplayableValue(parcel.actualWeightKg)) {
    rows.push({ label: isHi ? 'वास्तविक वजन' : 'Actual weight', value: `${parcel.actualWeightKg} kg` });
  }
  if (isDisplayableValue(parcel.volumetricWeightKg)) {
    rows.push({ label: isHi ? 'वॉल्यूमेट्रिक वजन' : 'Volumetric weight', value: `${parcel.volumetricWeightKg} kg` });
  }
  if (isDisplayableValue(parcel.chargeableWeightKg)) {
    rows.push({ label: isHi ? 'चार्ज वजन' : 'Chargeable weight', value: `${parcel.chargeableWeightKg} kg` });
  }
  if (
    isDisplayableValue(parcel.lengthCm) &&
    isDisplayableValue(parcel.widthCm) &&
    isDisplayableValue(parcel.heightCm)
  ) {
    rows.push({
      label: isHi ? 'आकार' : 'Dimensions',
      value: `${parcel.lengthCm}×${parcel.widthCm}×${parcel.heightCm} cm`,
    });
  }

  // Section 3 (Parcel) dynamic custom fields placed directly inside Parcel details
  for (const cf of customFields) {
    if (cf.section === 3) {
      rows.push({ label: cf.label, value: formatDisplayValue(cf.value) });
    }
  }

  if (billing && isDisplayableValue(billing.boxesCount)) {
    rows.push({ label: isHi ? 'बॉक्स' : 'Boxes', value: formatDisplayValue(billing.boxesCount) });
  }
  if (billing && isDisplayableValue(billing.paymentMode)) {
    rows.push({ label: isHi ? 'भुगतान' : 'Payment', value: formatSentenceCaseEnum(billing.paymentMode) });
  }
  if (billing && billing.paymentMode === 'COD' && isDisplayableValue(billing.codAmount)) {
    rows.push({ label: isHi ? 'COD राशि' : 'COD amount', value: `₹ ${billing.codAmount}` });
  }

  const canonicalDeclared =
    billing?.declaredValue !== undefined && billing?.declaredValue !== null
      ? billing.declaredValue
      : parcel.declaredValueInr;
  if (isDisplayableValue(canonicalDeclared)) {
    rows.push({ label: isHi ? 'घोषित मूल्य' : 'Declared value', value: `₹ ${canonicalDeclared}` });
  }
  if (billing && isDisplayableValue(billing.invoiceNumber)) {
    rows.push({ label: isHi ? 'इनवॉइस संख्या' : 'Invoice number', value: formatDisplayValue(billing.invoiceNumber) });
  }
  if (billing && isDisplayableValue(billing.ewayBillNumber)) {
    rows.push({ label: isHi ? 'ई-वे बिल' : 'E-Way Bill', value: formatDisplayValue(billing.ewayBillNumber) });
  }

  // Section 4 (Billing) dynamic custom fields placed directly inside Billing details, plus legacy sec0
  for (const cf of customFields) {
    if (cf.section === 4 || cf.section === 0) {
      rows.push({ label: cf.label, value: formatDisplayValue(cf.value) });
    }
  }

  return rows;
}
