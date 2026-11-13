import { Request, Response } from 'express';
import { pricingService } from './pricing.service.js';
import { sendSuccess, sendError } from '../../shared/utils/response.util.js';
import { logAuditEvent } from '../audit/audit.model.js';

export class PricingController {
  async getAllRates(req: Request, res: Response): Promise<void> {
    try {
      const rates = await pricingService.getAllRules();
      sendSuccess(res, rates, 'Retail rate rules fetched');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to fetch rates', 500);
    }
  }

  async createRate(req: Request, res: Response): Promise<void> {
    try {
      const newRule = await pricingService.createRule(req.body, req.user?.id);

      await logAuditEvent({
        action: 'CREATE_PRICING_RULE',
        performedBy: req.user?.id || 'system',
        userEmail: req.user?.email,
        targetEntity: 'PricingRule',
        targetId: newRule._id.toString(),
        changes: req.body,
        ipAddress: req.ip,
      });

      sendSuccess(res, newRule, 'Rate rule created successfully', 201);
    } catch (err: any) {
      sendError(res, err.message || 'Failed to create rate rule', 400);
    }
  }

  async updateRate(req: Request, res: Response): Promise<void> {
    try {
      const id = req.params.id as string;
      const updated = await pricingService.updateRule(id, req.body);
      if (!updated) {
        sendError(res, 'Rate rule not found', 404);
        return;
      }

      await logAuditEvent({
        action: 'UPDATE_PRICING_RULE',
        performedBy: req.user?.id || 'system',
        userEmail: req.user?.email,
        targetEntity: 'PricingRule',
        targetId: id,
        changes: req.body,
        ipAddress: req.ip,
      });

      sendSuccess(res, updated, 'Rate rule updated successfully');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to update rate rule', 400);
    }
  }

  async calculatePrice(req: Request, res: Response): Promise<void> {
    try {
      const calculation = await pricingService.calculatePrice(req.body);

      await logAuditEvent({
        action: 'CALCULATE_RETAIL_PRICE',
        performedBy: req.user?.id || 'system',
        userEmail: req.user?.email,
        targetEntity: 'PricingRule',
        changes: { input: req.body, result: calculation },
        ipAddress: req.ip,
      });

      sendSuccess(res, calculation, 'Shipment cost computed successfully');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to calculate price', 400);
    }
  }
}

export const pricingController = new PricingController();

