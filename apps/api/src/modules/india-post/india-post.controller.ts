import { Request, Response } from 'express';
import { indiaPostTariffService } from './india-post-tariff.service.js';
import { IndiaPostApiError } from './india-post.client.js';
import { sendSuccess, sendError } from '../../shared/utils/response.util.js';
import { logAuditEvent } from '../audit/audit.model.js';

export class IndiaPostController {
  async calculateRetailTariff(req: Request, res: Response): Promise<void> {
    try {
      const result = await indiaPostTariffService.calculateRetail(req.body);
      sendSuccess(res, result, 'India Post retail tariff calculated');
    } catch (err: any) {
      if (err instanceof IndiaPostApiError) {
        sendError(res, err.message, err.statusCode);
        return;
      }
      sendError(res, 'Failed to calculate India Post retail tariff', 500);
    }
  }

  async calculateBusinessTariff(req: Request, res: Response): Promise<void> {
    try {
      const result = await indiaPostTariffService.calculateBusiness(req.body);

      await logAuditEvent({
        action: 'CALCULATE_INDIA_POST_BUSINESS_TARIFF',
        performedBy: req.user?.id || 'system',
        userEmail: req.user?.email,
        targetEntity: 'IndiaPostTariff',
        changes: { input: req.body, finalAmount: result.finalAmount },
        ipAddress: req.ip,
      });

      sendSuccess(res, result, 'India Post business parcel tariff calculated');
    } catch (err: any) {
      if (err instanceof IndiaPostApiError) {
        sendError(res, err.message, err.statusCode);
        return;
      }
      sendError(res, 'Failed to calculate India Post business parcel tariff', 500);
    }
  }
}

export const indiaPostController = new IndiaPostController();
