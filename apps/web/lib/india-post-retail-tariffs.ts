/**
 * Centralized India Post Retail Tariff Schedule & Calculator
 *
 * Authoritative Source:
 *   Ministry of Communications (Department of Posts)
 *   Gazette Notification: S.O. 4241(E)
 *   Published: 31 July 2026 | Effective Date: 1 August 2026
 *   - Table III (Page 5): India Post Parcel — Retail
 *   - Table IV (Pages 5–6): Speed Post Parcel — Retail
 *
 * Notes:
 * - All tariff amounts are in INR, exclusive of applicable GST (18%).
 * - Volumetric weight divisor: 5000 (L × B × H in cm / 5000), per Department of Posts rules.
 * - Chargeable weight: max(actualWeightKg, volumetricWeightKg).
 * - Above 5000 g: 4001–5000 g slab rate + every additional 1 kg or part thereof.
 */

import { volumetricWeightKg, chargeableWeightKg } from './shipping';

export const RETAIL_TARIFF_METADATA = {
  gazetteNotification: 'S.O. 4241(E)',
  publishedDate: '2026-07-31',
  effectiveDate: '2026-08-01',
  effectiveDateDisplayEn: '1 August 2026',
  effectiveDateDisplayHi: '1 अगस्त 2026',
  volumetricDivisor: 5000,
  gstRatePercent: 18,
} as const;

export type RetailServiceId =
  | 'india_post_parcel_retail'
  | 'speed_post_parcel_retail'
  | 'international_ems';

export type DomesticDestinationCategory =
  | 'local'
  | 'within_state'
  | 'zone_metro'
  | 'other_states';

export type DestinationCategory = DomesticDestinationCategory | 'international';

export interface RetailWeightSlabRow {
  id: string;
  minGrams: number;
  maxGrams: number | null; // null represents additional 1 kg rate above 5000 g
  labelEn: string;
  labelHi: string;
  rates: Record<DomesticDestinationCategory, number>;
}

export interface RetailServiceDefinition {
  id: RetailServiceId;
  nameEn: string;
  nameHi: string;
  gazetteReference: string;
  slabs: readonly RetailWeightSlabRow[];
  additionalPerKg: Record<DomesticDestinationCategory, number>;
}

const SHARED_WEIGHT_SLABS_META: Array<{
  id: string;
  minGrams: number;
  maxGrams: number;
  labelEn: string;
  labelHi: string;
}> = [
  { id: '0_500', minGrams: 0, maxGrams: 500, labelEn: 'Up to 500 g', labelHi: '500 ग्राम तक' },
  { id: '501_1000', minGrams: 501, maxGrams: 1000, labelEn: '501–1000 g', labelHi: '501–1000 ग्राम' },
  { id: '1001_1500', minGrams: 1001, maxGrams: 1500, labelEn: '1001–1500 g', labelHi: '1001–1500 ग्राम' },
  { id: '1501_2000', minGrams: 1501, maxGrams: 2000, labelEn: '1501–2000 g', labelHi: '1501–2000 ग्राम' },
  { id: '2001_3000', minGrams: 2001, maxGrams: 3000, labelEn: '2001–3000 g', labelHi: '2001–3000 ग्राम' },
  { id: '3001_4000', minGrams: 3001, maxGrams: 4000, labelEn: '3001–4000 g', labelHi: '3001–4000 ग्राम' },
  { id: '4001_5000', minGrams: 4001, maxGrams: 5000, labelEn: '4001–5000 g', labelHi: '4001–5000 ग्राम' },
];

export const INDIA_POST_PARCEL_RETAIL: RetailServiceDefinition = {
  id: 'india_post_parcel_retail',
  nameEn: 'India Post Parcel — Retail',
  nameHi: 'भारतीय डाक पार्सल — खुदरा (Retail)',
  gazetteReference: 'Table III, Page 5 — S.O. 4241(E)',
  slabs: [
    { ...SHARED_WEIGHT_SLABS_META[0], rates: { local: 28, within_state: 65, zone_metro: 70, other_states: 72 } },
    { ...SHARED_WEIGHT_SLABS_META[1], rates: { local: 48, within_state: 91, zone_metro: 106, other_states: 114 } },
    { ...SHARED_WEIGHT_SLABS_META[2], rates: { local: 60, within_state: 117, zone_metro: 142, other_states: 171 } },
    { ...SHARED_WEIGHT_SLABS_META[3], rates: { local: 87, within_state: 160, zone_metro: 198, other_states: 239 } },
    { ...SHARED_WEIGHT_SLABS_META[4], rates: { local: 116, within_state: 219, zone_metro: 277, other_states: 337 } },
    { ...SHARED_WEIGHT_SLABS_META[5], rates: { local: 145, within_state: 268, zone_metro: 344, other_states: 420 } },
    { ...SHARED_WEIGHT_SLABS_META[6], rates: { local: 174, within_state: 324, zone_metro: 420, other_states: 515 } },
  ],
  additionalPerKg: { local: 30, within_state: 50, zone_metro: 70, other_states: 90 },
};

export const SPEED_POST_PARCEL_RETAIL: RetailServiceDefinition = {
  id: 'speed_post_parcel_retail',
  nameEn: 'Speed Post Parcel — Retail',
  nameHi: 'स्पीड पोस्ट पार्सल — खुदरा (Retail)',
  gazetteReference: 'Table IV, Pages 5–6 — S.O. 4241(E)',
  slabs: [
    { ...SHARED_WEIGHT_SLABS_META[0], rates: { local: 28, within_state: 76, zone_metro: 82, other_states: 90 } },
    { ...SHARED_WEIGHT_SLABS_META[1], rates: { local: 48, within_state: 101, zone_metro: 137, other_states: 143 } },
    { ...SHARED_WEIGHT_SLABS_META[2], rates: { local: 60, within_state: 130, zone_metro: 182, other_states: 228 } },
    { ...SHARED_WEIGHT_SLABS_META[3], rates: { local: 87, within_state: 178, zone_metro: 254, other_states: 319 } },
    { ...SHARED_WEIGHT_SLABS_META[4], rates: { local: 116, within_state: 243, zone_metro: 355, other_states: 450 } },
    { ...SHARED_WEIGHT_SLABS_META[5], rates: { local: 145, within_state: 298, zone_metro: 441, other_states: 560 } },
    { ...SHARED_WEIGHT_SLABS_META[6], rates: { local: 174, within_state: 361, zone_metro: 539, other_states: 686 } },
  ],
  additionalPerKg: { local: 35, within_state: 60, zone_metro: 95, other_states: 120 },
};

export const DOMESTIC_RETAIL_SERVICES: Record<
  Exclude<RetailServiceId, 'international_ems'>,
  RetailServiceDefinition
> = {
  india_post_parcel_retail: INDIA_POST_PARCEL_RETAIL,
  speed_post_parcel_retail: SPEED_POST_PARCEL_RETAIL,
};

export const DESTINATION_LABELS: Record<
  DestinationCategory,
  { en: string; hi: string }
> = {
  local: { en: 'Local', hi: 'स्थानीय (Local)' },
  within_state: { en: 'Within State', hi: 'राज्य भीतर (Within State)' },
  zone_metro: { en: 'Zone / Metro', hi: 'ज़ोन / मेट्रो (Zone / Metro)' },
  other_states: { en: 'Other States', hi: 'अन्य राज्य (Other States)' },
  international: { en: 'International (EMS Major Hubs)', hi: 'अंतर्राष्ट्रीय (EMS प्रमुख केंद्र)' },
};

export interface InternationalTariffRow {
  service: string;
  serviceHi: string;
  destination: string;
  destinationHi: string;
  weightSlab: string;
  weightSlabHi: string;
  baseRate: number;
  additionalRate: string;
  additionalRateHi: string;
  gst: string;
}

export const INTERNATIONAL_RATES: readonly InternationalTariffRow[] = [
  {
    service: 'International Speed Post (EMS)',
    serviceHi: 'इंटरनेशनल स्पीड पोस्ट (ईएमएस)',
    destination: 'Gulf & Middle East (UAE, Saudi, Oman)',
    destinationHi: 'खाड़ी देश (यूएई, सऊदी, ओमान)',
    weightSlab: 'Up to 250 grams',
    weightSlabHi: '250 ग्राम तक',
    baseRate: 550,
    additionalRate: '₹120 per addl. 250g',
    additionalRateHi: '₹120 प्रति अतिरिक्त 250 ग्राम',
    gst: '+18% GST',
  },
  {
    service: 'International Speed Post (EMS)',
    serviceHi: 'इंटरनेशनल स्पीड पोस्ट (ईएमएस)',
    destination: 'UK, Europe & Australia',
    destinationHi: 'यूके, यूरोप एवं ऑस्ट्रेलिया',
    weightSlab: 'Up to 250 grams',
    weightSlabHi: '250 ग्राम तक',
    baseRate: 750,
    additionalRate: '₹180 per addl. 250g',
    additionalRateHi: '₹180 प्रति अतिरिक्त 250 ग्राम',
    gst: '+18% GST',
  },
  {
    service: 'International Speed Post (EMS)',
    serviceHi: 'इंटरनेशनल स्पीड पोस्ट (ईएमएस)',
    destination: 'USA, Canada & Americas',
    destinationHi: 'अमेरिका, कनाडा एवं अमेरिका महाद्वीप',
    weightSlab: 'Up to 250 grams',
    weightSlabHi: '250 ग्राम तक',
    baseRate: 850,
    additionalRate: '₹220 per addl. 250g',
    additionalRateHi: '₹220 प्रति अतिरिक्त 250 ग्राम',
    gst: '+18% GST',
  },
  {
    service: 'International Air Parcel',
    serviceHi: 'इंटरनेशनल एयर पार्सल',
    destination: 'Worldwide Major Hubs',
    destinationHi: 'विश्वव्यापी प्रमुख केंद्र',
    weightSlab: 'First 1 kg',
    weightSlabHi: 'प्रथम 1 किग्रा',
    baseRate: 980,
    additionalRate: 'Country tariff chart applies',
    additionalRateHi: 'देश अनुसार डाक दर लागू',
    gst: '+18% GST',
  },
  {
    service: 'International Tracked Packet Service',
    serviceHi: 'इंटरनेशनल ट्रैक्ड पैकेट सेवा',
    destination: 'Eligible E-Commerce Corridors (Up to 2kg)',
    destinationHi: 'अनुमत ई-कॉमर्स कॉरिडोर (2 किग्रा तक)',
    weightSlab: 'Up to 500 grams',
    weightSlabHi: '500 ग्राम तक',
    baseRate: 400,
    additionalRate: '₹100 per addl. 500g',
    additionalRateHi: '₹100 प्रति अतिरिक्त 500 ग्राम',
    gst: '+18% GST',
  },
];

export interface RetailRateCalculationInput {
  serviceId: RetailServiceId;
  destination: DestinationCategory;
  actualWeightKg: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
  originPincode?: string;
  destinationPincode?: string;
}

export interface RetailRateCalculationSuccess {
  ok: true;
  serviceId: RetailServiceId;
  destination: DestinationCategory;
  actualWeightKg: number;
  volumetricWeightKg: number;
  chargeableWeightKg: number;
  chargeableWeightGrams: number;
  isVolumetricHigher: boolean;
  divisorUsed: number;
  matchedSlabLabelEn: string;
  matchedSlabLabelHi: string;
  additionalKgUnits: number;
  baseSlabTariff: number;
  additionalKgCharge: number;
  baseTariff: number;
  gstRatePercent: number;
  gstAmount: number;
  totalAmount: number;
}

export interface RetailRateCalculationError {
  ok: false;
  errors: string[];
}

export type RetailRateCalculationResult =
  | RetailRateCalculationSuccess
  | RetailRateCalculationError;

const PINCODE_REGEX = /^[1-9][0-9]{5}$/;

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

export function validateRetailRateInput(input: RetailRateCalculationInput): string[] {
  const errors: string[] = [];

  if (!Number.isFinite(input.actualWeightKg) || input.actualWeightKg <= 0) {
    errors.push('Actual weight must be a valid number greater than 0 kg.');
  }
  if (!Number.isFinite(input.lengthCm) || input.lengthCm <= 0) {
    errors.push('Length must be a valid number greater than 0 cm.');
  }
  if (!Number.isFinite(input.widthCm) || input.widthCm <= 0) {
    errors.push('Width must be a valid number greater than 0 cm.');
  }
  if (!Number.isFinite(input.heightCm) || input.heightCm <= 0) {
    errors.push('Height must be a valid number greater than 0 cm.');
  }

  const validServices: RetailServiceId[] = [
    'india_post_parcel_retail',
    'speed_post_parcel_retail',
    'international_ems',
  ];
  if (!validServices.includes(input.serviceId)) {
    errors.push(`Unsupported service selection: ${String(input.serviceId)}`);
  }

  if (input.serviceId === 'international_ems') {
    if (input.destination !== 'international') {
      errors.push('International Speed Post (EMS) requires the International destination category.');
    }
  } else {
    const domesticDestinations: DomesticDestinationCategory[] = [
      'local',
      'within_state',
      'zone_metro',
      'other_states',
    ];
    if (!domesticDestinations.includes(input.destination as DomesticDestinationCategory)) {
      errors.push(`Unsupported domestic destination category: ${String(input.destination)}`);
    }
  }

  if (input.originPincode !== undefined && input.originPincode.trim() !== '') {
    if (!PINCODE_REGEX.test(input.originPincode.trim())) {
      errors.push('Origin PIN code must be a valid 6-digit Indian PIN code.');
    }
  }
  if (input.destinationPincode !== undefined && input.destinationPincode.trim() !== '') {
    if (!PINCODE_REGEX.test(input.destinationPincode.trim())) {
      errors.push('Destination PIN code must be a valid 6-digit Indian PIN code.');
    }
  }

  return errors;
}

export function calculateRetailRate(
  input: RetailRateCalculationInput
): RetailRateCalculationResult {
  const errors = validateRetailRateInput(input);
  if (errors.length > 0) {
    return { ok: false, errors };
  }

  const divisor = RETAIL_TARIFF_METADATA.volumetricDivisor;
  const volKg = volumetricWeightKg(input.lengthCm, input.widthCm, input.heightCm, divisor);
  const chgKg = chargeableWeightKg(input.actualWeightKg, volKg);
  const isVolumetricHigher = volKg > input.actualWeightKg;
  // Preserve sub-gram precision while eliminating IEEE-754 float noise
  const chargeableGrams = Math.round(chgKg * 1_000_000) / 1000;

  if (input.serviceId === 'international_ems') {
    // Existing indicative EMS UK/Europe/Australia 250g slab logic preserved for non-domestic option
    const slabs = Math.ceil(chargeableGrams / 250);
    const baseSlabTariff = 750;
    const additionalKgCharge = slabs <= 1 ? 0 : (slabs - 1) * 180;
    const baseTariff = baseSlabTariff + additionalKgCharge;
    const gstAmount = roundCurrency(baseTariff * (RETAIL_TARIFF_METADATA.gstRatePercent / 100));
    return {
      ok: true,
      serviceId: input.serviceId,
      destination: input.destination,
      actualWeightKg: input.actualWeightKg,
      volumetricWeightKg: volKg,
      chargeableWeightKg: chgKg,
      chargeableWeightGrams: chargeableGrams,
      isVolumetricHigher,
      divisorUsed: divisor,
      matchedSlabLabelEn: slabs <= 1 ? 'Up to 250 g' : `Up to 250 g + ${slabs - 1} × 250 g`,
      matchedSlabLabelHi: slabs <= 1 ? '250 ग्राम तक' : `250 ग्राम + ${slabs - 1} × 250 ग्राम`,
      additionalKgUnits: Math.max(0, slabs - 1),
      baseSlabTariff,
      additionalKgCharge,
      baseTariff,
      gstRatePercent: RETAIL_TARIFF_METADATA.gstRatePercent,
      gstAmount,
      totalAmount: roundCurrency(baseTariff + gstAmount),
    };
  }

  const service = DOMESTIC_RETAIL_SERVICES[input.serviceId];
  const dest = input.destination as DomesticDestinationCategory;

  let baseSlabTariff: number;
  let additionalKgUnits = 0;
  let additionalKgCharge = 0;
  let matchedSlabLabelEn: string;
  let matchedSlabLabelHi: string;

  if (chargeableGrams <= 5000) {
    const matchedSlab = service.slabs.find(
      (slab) => slab.maxGrams !== null && chargeableGrams <= slab.maxGrams
    );
    if (!matchedSlab) {
      return { ok: false, errors: ['Unable to match weight slab for the given weight.'] };
    }
    baseSlabTariff = matchedSlab.rates[dest];
    matchedSlabLabelEn = matchedSlab.labelEn;
    matchedSlabLabelHi = matchedSlab.labelHi;
  } else {
    const topSlab = service.slabs[service.slabs.length - 1];
    baseSlabTariff = topSlab.rates[dest];
    additionalKgUnits = Math.ceil((chargeableGrams - 5000) / 1000);
    additionalKgCharge = additionalKgUnits * service.additionalPerKg[dest];
    matchedSlabLabelEn = `4001–5000 g + ${additionalKgUnits} addl. kg`;
    matchedSlabLabelHi = `4001–5000 ग्राम + ${additionalKgUnits} अतिरिक्त किग्रा`;
  }

  const baseTariff = baseSlabTariff + additionalKgCharge;
  const gstAmount = roundCurrency(baseTariff * (RETAIL_TARIFF_METADATA.gstRatePercent / 100));
  const totalAmount = roundCurrency(baseTariff + gstAmount);

  return {
    ok: true,
    serviceId: input.serviceId,
    destination: input.destination,
    actualWeightKg: input.actualWeightKg,
    volumetricWeightKg: volKg,
    chargeableWeightKg: chgKg,
    chargeableWeightGrams: chargeableGrams,
    isVolumetricHigher,
    divisorUsed: divisor,
    matchedSlabLabelEn,
    matchedSlabLabelHi,
    additionalKgUnits,
    baseSlabTariff,
    additionalKgCharge,
    baseTariff,
    gstRatePercent: RETAIL_TARIFF_METADATA.gstRatePercent,
    gstAmount,
    totalAmount,
  };
}
