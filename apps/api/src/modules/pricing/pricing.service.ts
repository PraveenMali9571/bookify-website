import { PricingRuleModel, PricingRuleDocument } from './pricing.model.js';
import {
  IPricingCalculateRequest,
  IPricingCalculateResult,
  IPricingRule,
} from '@bookify/shared-types';
import {
  determineZoneFromPincode,
  computeShipmentPricing,
  calculateVolumetricWeight,
} from './pricing.calculator.js';

export class PricingService {
  async getAllRules(): Promise<PricingRuleDocument[]> {
    return PricingRuleModel.find().sort({ updatedAt: -1 });
  }

  async getActiveRules(): Promise<PricingRuleDocument[]> {
    return PricingRuleModel.find({ status: 'ACTIVE' }).sort({ destinationZone: 1, baseRateInr: 1 });
  }

  async createRule(data: Partial<IPricingRule>, userId?: string): Promise<PricingRuleDocument> {
    const rule = new PricingRuleModel({
      ...data,
      createdBy: userId,
      effectiveFrom: data.effectiveFrom || new Date(),
    });
    return rule.save();
  }

  async updateRule(id: string, data: Partial<IPricingRule>): Promise<PricingRuleDocument | null> {
    return PricingRuleModel.findByIdAndUpdate(id, { ...data, updatedAt: new Date() }, { new: true });
  }

  async calculatePrice(req: IPricingCalculateRequest): Promise<IPricingCalculateResult> {
    const destinationZone = determineZoneFromPincode(req.destinationPincode);

    // Query active rule matching carrier and zone, or fallback
    let rule = await PricingRuleModel.findOne({
      status: 'ACTIVE',
      destinationZone,
      ...(req.serviceCarrier ? { serviceCarrier: req.serviceCarrier } : {}),
    });

    if (!rule) {
      // Fallback to REST_OF_INDIA or default active rule
      rule = await PricingRuleModel.findOne({
        status: 'ACTIVE',
        destinationZone: 'REST_OF_INDIA',
      });
    }

    if (!rule) {
      // Fallback default rule when database has not configured custom rates yet
      rule = new PricingRuleModel({
        serviceCarrier: req.serviceCarrier || 'Standard Regional Logistics',
        originPincodePrefix: '313',
        destinationZone,
        minWeightKg: 0,
        maxWeightKg: 0.5,
        baseRateInr: 70,
        additionalWeightPerKgRateInr: 45,
        volumetricDivisor: 5000,
        gstPercentage: 18,
        fuelSurchargePercentage: 5,
        docketChargeInr: 20,
        transitEstimateDays: '3-5 Business Days',
        effectiveFrom: new Date(),
        status: 'ACTIVE',
      });
    }

    return computeShipmentPricing(req, rule);
  }

  async seedDefaultRulesIfEmpty(): Promise<void> {
    try {
      const count = await PricingRuleModel.countDocuments();
      if (count === 0) {
        const sampleRules: Partial<IPricingRule>[] = [
          {
            serviceCarrier: 'Bookify Udaipur Intra-City Express',
            originPincodePrefix: '313',
            destinationZone: 'LOCAL_UDAIPUR',
            minWeightKg: 0,
            maxWeightKg: 1,
            baseRateInr: 50,
            additionalWeightPerKgRateInr: 25,
            volumetricDivisor: 5000,
            gstPercentage: 18,
            fuelSurchargePercentage: 0,
            docketChargeInr: 10,
            transitEstimateDays: 'Same-Day / Next-Day',
            effectiveFrom: new Date(),
            status: 'ACTIVE',
          },
          {
            serviceCarrier: 'Rajasthan Regional Surface',
            originPincodePrefix: '313',
            destinationZone: 'RAJASTHAN_REGIONAL',
            minWeightKg: 0,
            maxWeightKg: 0.5,
            baseRateInr: 65,
            additionalWeightPerKgRateInr: 40,
            volumetricDivisor: 5000,
            gstPercentage: 18,
            fuelSurchargePercentage: 5,
            docketChargeInr: 15,
            transitEstimateDays: '1-3 Business Days',
            effectiveFrom: new Date(),
            status: 'ACTIVE',
          },
          {
            serviceCarrier: 'National Express Cargo',
            originPincodePrefix: '313',
            destinationZone: 'REST_OF_INDIA',
            minWeightKg: 0,
            maxWeightKg: 0.5,
            baseRateInr: 95,
            additionalWeightPerKgRateInr: 60,
            volumetricDivisor: 5000,
            gstPercentage: 18,
            fuelSurchargePercentage: 10,
            docketChargeInr: 25,
            transitEstimateDays: '3-5 Business Days',
            effectiveFrom: new Date(),
            status: 'ACTIVE',
          },
        ];

        await PricingRuleModel.insertMany(sampleRules);
        console.log('[Bookify Pricing] Standard logistics rate slabs seeded.');
      }
    } catch (err) {
      console.warn('[Bookify Pricing] Sample rate rules seeding skipped.');
    }
  }
}

export const pricingService = new PricingService();

