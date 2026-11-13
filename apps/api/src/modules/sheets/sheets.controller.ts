import { Request, Response } from 'express';
import { sheetsService } from './sheets.service.js';
import { sendSuccess, sendError } from '../../shared/utils/response.util.js';

export class SheetsController {
  async getSyncJobs(req: Request, res: Response): Promise<void> {
    try {
      const jobs = await sheetsService.getRecentSyncJobs();
      sendSuccess(res, jobs, 'Google Sheets sync history fetched');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to fetch sync jobs', 500);
    }
  }

  async retryJob(req: Request, res: Response): Promise<void> {
    try {
      const id = req.params.id as string;
      await sheetsService.processJob(id);
      sendSuccess(res, null, 'Retry triggered for sync job');
    } catch (err: any) {
      sendError(res, err.message || 'Failed to retry sync job', 400);
    }
  }
}

export const sheetsController = new SheetsController();

