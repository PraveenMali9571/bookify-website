import { Request, Response } from 'express';
import { indiaPostTrackingService } from './tracking.service.js';
import { IndiaPostApiError } from '../india-post/india-post.client.js';
import { sendSuccess, sendError } from '../../shared/utils/response.util.js';
import { logAuditEvent } from '../audit/audit.model.js';

export class TrackingController {
  async trackCustomerSingle(req: Request, res: Response): Promise<void> {
    try {
      const customerId = req.customer?.id;
      if (!customerId) {
        sendError(res, 'Customer authentication required', 401);
        return;
      }

      const articleNumber = String(req.params.articleNumber || '');
      const result = await indiaPostTrackingService.trackForCustomer(customerId, articleNumber);
      sendSuccess(res, result, 'Consignment tracking retrieved');
    } catch (err: any) {
      if (err instanceof IndiaPostApiError) {
        sendError(res, err.message, err.statusCode);
        return;
      }
      sendError(res, 'Failed to retrieve consignment tracking', 500);
    }
  }

  async trackAdminSingle(req: Request, res: Response): Promise<void> {
    try {
      const articleNumber = String(req.params.articleNumber || '');
      const result = await indiaPostTrackingService.trackSingle(articleNumber);

      await logAuditEvent({
        action: 'ADMIN_TRACK_SINGLE',
        performedBy: req.user?.id || 'system',
        userEmail: req.user?.email,
        targetEntity: 'ConsignmentTracking',
        targetId: result.articleNumber,
        ipAddress: req.ip,
      });

      sendSuccess(res, result, 'Consignment tracking retrieved');
    } catch (err: any) {
      if (err instanceof IndiaPostApiError) {
        sendError(res, err.message, err.statusCode);
        return;
      }
      sendError(res, 'Failed to retrieve consignment tracking', 500);
    }
  }

  async trackAdminBulk(req: Request, res: Response): Promise<void> {
    try {
      const articles: string[] = Array.isArray(req.body?.articles) ? req.body.articles : [];
      const result = await indiaPostTrackingService.trackBulk(articles);

      await logAuditEvent({
        action: 'ADMIN_TRACK_BULK',
        performedBy: req.user?.id || 'system',
        userEmail: req.user?.email,
        targetEntity: 'ConsignmentTracking',
        changes: {
          validCount: result.validCount,
          foundCount: result.results.length,
          missingCount: result.missingArticles.length,
        },
        ipAddress: req.ip,
      });

      sendSuccess(res, result, 'Bulk consignment tracking retrieved');
    } catch (err: any) {
      if (err instanceof IndiaPostApiError) {
        sendError(res, err.message, err.statusCode);
        return;
      }
      sendError(res, 'Failed to retrieve bulk consignment tracking', 500);
    }
  }
}

export const trackingController = new TrackingController();
