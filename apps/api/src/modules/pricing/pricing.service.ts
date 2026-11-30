import mongoose from 'mongoose';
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

const DEFAULT_SAMPLE_RULES: any[] = [
  {
    _id: 'rule-local-01',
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
    _id: 'rule-regional-02',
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
    _id: 'rule-national-03',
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

let memoryRules: any[] = [...DEFAULT_SAMPLE_RULES];

export class PricingService {
  async getAllRules(): Promise<any[]> {
    const isDbConnected = mongoose.connection.readyState === 1;
    if (!isDbConnected) {
      return memoryRules;
    }
    return PricingRuleModel.find().sort({ updatedAt: -1 }).lean();
  }

  async getActiveRules(): Promise<any[]> {
    const isDbConnected = mongoose.connection.readyState === 1;
    if (!isDbConnected) {
      return memoryRules.filter((r) => r.status === 'ACTIVE');
    }
    return PricingRuleModel.find({ status: 'ACTIVE' }).sort({ destinationZone: 1, baseRateInr: 1 }).lean();
  }

  async createRule(data: Partial<IPricingRule>, userId?: string): Promise<any> {
    const isDbConnected = mongoose.connection.readyState === 1;
    if (!isDbConnected) {
      const newRule = {
        ...data,
        _id: `rule-mem-${Date.now()}`,
        createdBy: userId,
        effectiveFrom: data.effectiveFrom || new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      memoryRules.unshift(newRule);
      return newRule;
    }

    const rule = new PricingRuleModel({
      ...data,
      createdBy: userId,
      effectiveFrom: data.effectiveFrom || new Date(),
    });
    return rule.save();
  }

  async updateRule(id: string, data: Partial<IPricingRule>): Promise<any | null> {
    const isDbConnected = mongoose.connection.readyState === 1;
    if (!isDbConnected) {
      const idx = memoryRules.findIndex((r) => r._id === id);
      if (idx === -1) return null;
      memoryRules[idx] = { ...memoryRules[idx], ...data, updatedAt: new Date() };
      return memoryRules[idx];
    }
    return PricingRuleModel.findByIdAndUpdate(id, { ...data, updatedAt: new Date() }, { new: true });
  }

  async calculatePrice(req: IPricingCalculateRequest): Promise<IPricingCalculateResult> {
    const destinationZone = determineZoneFromPincode(req.destinationPincode);
    const isDbConnected = mongoose.connection.readyState === 1;

    let rule: any;

    if (isDbConnected) {
      rule = await PricingRuleModel.findOne({
        status: 'ACTIVE',
        destinationZone,
        ...(req.serviceCarrier ? { serviceCarrier: req.serviceCarrier } : {}),
      });

      if (!rule) {
        rule = await PricingRuleModel.findOne({
          status: 'ACTIVE',
          destinationZone: 'REST_OF_INDIA',
        });
      }
    } else {
      rule = memoryRules.find(
        (r) =>
          r.status === 'ACTIVE' &&
          r.destinationZone === destinationZone &&
          (!req.serviceCarrier || r.serviceCarrier === req.serviceCarrier)
      );

      if (!rule) {
        rule = memoryRules.find((r) => r.status === 'ACTIVE' && r.destinationZone === 'REST_OF_INDIA');
      }
    }

    if (!rule) {
      // Fallback default rule
      rule = {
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
      };
    }

    return computeShipmentPricing(req, rule);
  }

  async seedDefaultRulesIfEmpty(): Promise<void> {
    try {
      const isDbConnected = mongoose.connection.readyState === 1;
      if (!isDbConnected) return;

      const count = await PricingRuleModel.countDocuments();
      if (count === 0) {
        await PricingRuleModel.insertMany(DEFAULT_SAMPLE_RULES);
        console.log('[Bookify Pricing] Standard logistics rate slabs seeded.');
      }
    } catch (err) {
      console.warn('[Bookify Pricing] Sample rate rules seeding skipped.');
    }
  }
}

export const pricingService = new PricingService();
