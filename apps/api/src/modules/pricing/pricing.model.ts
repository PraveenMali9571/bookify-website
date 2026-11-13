import mongoose, { Schema, Document } from 'mongoose';
import { IPricingRule } from '@bookify/shared-types';

export interface PricingRuleDocument extends Omit<IPricingRule, '_id'>, Document {}

const PricingRuleSchema = new Schema<PricingRuleDocument>(
  {
    serviceCarrier: { type: String, required: true, trim: true },
    originPincodePrefix: { type: String, default: '313' }, // Default Udaipur region
    destinationZone: { type: String, required: true, uppercase: true }, // e.g. NORTH, SOUTH, EAST, WEST, LOCAL
    minWeightKg: { type: Number, required: true, default: 0 },
    maxWeightKg: { type: Number, required: true, default: 0.5 },
    baseRateInr: { type: Number, required: true },
    additionalWeightPerKgRateInr: { type: Number, required: true, default: 0 },
    volumetricDivisor: { type: Number, required: true, default: 5000 },
    gstPercentage: { type: Number, required: true, default: 18 },
    fuelSurchargePercentage: { type: Number, default: 0 },
    docketChargeInr: { type: Number, default: 0 },
    transitEstimateDays: { type: String, default: '2-4 Days' },
    effectiveFrom: { type: Date, required: true, default: Date.now },
    effectiveUntil: { type: Date },
    status: { type: String, enum: ['DRAFT', 'ACTIVE', 'EXPIRED'], default: 'ACTIVE' },
    createdBy: { type: String },
  },
  { timestamps: true }
);

PricingRuleSchema.index({ serviceCarrier: 1, destinationZone: 1, status: 1 });
PricingRuleSchema.index({ effectiveFrom: 1, effectiveUntil: 1 });

export const PricingRuleModel = mongoose.model<PricingRuleDocument>('PricingRule', PricingRuleSchema);

