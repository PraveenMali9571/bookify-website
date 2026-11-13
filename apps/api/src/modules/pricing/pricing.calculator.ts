import {
  IPricingCalculateRequest,
  IPricingCalculateResult,
  IPricingRule,
} from '@bookify/shared-types';

export function calculateVolumetricWeight(
  lengthCm: number,
  widthCm: number,
  heightCm: number,
  divisor = 5000
): number {
  if (divisor <= 0) {
    throw new Error('Divisor must be greater than zero');
  }
  const raw = (lengthCm * widthCm * heightCm) / divisor;
  // Round to 2 decimal places
  return Math.round(raw * 100) / 100;
}

export function determineZoneFromPincode(pincode: string): string {
  const prefix2 = pincode.slice(0, 2);
  const prefix3 = pincode.slice(0, 3);

  if (prefix3 === '313') return 'LOCAL_UDAIPUR';
  if (['30', '31', '32', '33', '34'].includes(prefix2)) return 'RAJASTHAN_REGIONAL';
  if (['11', '12', '13', '14', '16', '17', '18', '19', '20', '21', '22', '24', '25', '26', '28'].includes(prefix2)) {
    return 'NORTH_ZONE';
  }
  if (['36', '37', '38', '39', '40', '41', '42', '43', '44'].includes(prefix2)) {
    return 'WEST_ZONE';
  }
  if (['50', '51', '52', '53', '56', '57', '58', '59', '60', '61', '62', '63', '64'].includes(prefix2)) {
    return 'SOUTH_ZONE';
  }
  if (['70', '71', '72', '73', '74', '80', '81', '82', '83', '84', '85'].includes(prefix2)) {
    return 'EAST_ZONE';
  }
  return 'REST_OF_INDIA';
}

export function computeShipmentPricing(
  req: IPricingCalculateRequest,
  rule: IPricingRule
): IPricingCalculateResult {
  const volumetricWeightKg = calculateVolumetricWeight(
    req.lengthCm,
    req.widthCm,
    req.heightCm,
    rule.volumetricDivisor || 5000
  );

  const chargeableWeightKg = Math.max(req.actualWeightKg, volumetricWeightKg);

  const baseRate = rule.baseRateInr;
  let additionalCharge = 0;

  if (chargeableWeightKg > rule.maxWeightKg && rule.additionalWeightPerKgRateInr > 0) {
    const extraWeight = chargeableWeightKg - rule.maxWeightKg;
    // Billed in 0.5kg or 1kg increments as per standard logistics practice
    const billingUnits = Math.ceil(extraWeight);
    additionalCharge = billingUnits * rule.additionalWeightPerKgRateInr;
  }

  const fuelCharge = (baseRate + additionalCharge) * (rule.fuelSurchargePercentage / 100);
  const docketCharge = rule.docketChargeInr || 0;
  const subtotal = baseRate + additionalCharge + fuelCharge + docketCharge;
  const gst = subtotal * (rule.gstPercentage / 100);
  const totalEstimated = Math.round((subtotal + gst) * 100) / 100;

  return {
    actualWeightKg: req.actualWeightKg,
    volumetricWeightKg,
    divisorUsed: rule.volumetricDivisor || 5000,
    chargeableWeightKg: Math.round(chargeableWeightKg * 100) / 100,
    appliedRuleId: rule._id?.toString(),
    carrierService: rule.serviceCarrier,
    baseRateInr: baseRate,
    additionalWeightChargeInr: Math.round(additionalCharge * 100) / 100,
    fuelSurchargeInr: Math.round(fuelCharge * 100) / 100,
    docketChargeInr: docketCharge,
    subtotalInr: Math.round(subtotal * 100) / 100,
    gstInr: Math.round(gst * 100) / 100,
    totalEstimatedInr: totalEstimated,
    transitEstimateDays: rule.transitEstimateDays,
    effectiveDate: new Date(rule.effectiveFrom).toLocaleDateString('en-IN'),
    calculatedAt: new Date().toISOString(),
  };
}

