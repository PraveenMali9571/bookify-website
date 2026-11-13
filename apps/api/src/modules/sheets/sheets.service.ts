import { google } from 'googleapis';
import mongoose, { Schema, Document } from 'mongoose';
import { ENV } from '../../config/env.js';
import { IGoogleSheetSyncJob, SyncEntity, SyncStatus } from '@bookify/shared-types';

export interface GoogleSheetSyncJobDocument extends Omit<IGoogleSheetSyncJob, '_id'>, Document {}

const GoogleSheetSyncJobSchema = new Schema<GoogleSheetSyncJobDocument>(
  {
    entityType: { type: String, required: true },
    entityId: { type: String, required: true, index: true },
    targetTab: { type: String, required: true },
    status: { type: String, enum: ['PENDING', 'SUCCESS', 'FAILED'], default: 'PENDING', index: true },
    attemptCount: { type: Number, default: 0 },
    lastAttemptAt: { type: Date },
    errorMessage: { type: String },
    payload: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

GoogleSheetSyncJobSchema.index({ entityId: 1, targetTab: 1 });

export const GoogleSheetSyncJobModel = mongoose.model<GoogleSheetSyncJobDocument>(
  'GoogleSheetSyncJob',
  GoogleSheetSyncJobSchema
);

export class SheetsService {
  private sheetsClient: any = null;

  private getClient() {
    if (this.sheetsClient) return this.sheetsClient;

    if (!ENV.GOOGLE_SERVICE_ACCOUNT_EMAIL || !ENV.GOOGLE_PRIVATE_KEY) {
      return null;
    }

    try {
      const auth = new google.auth.JWT({
        email: ENV.GOOGLE_SERVICE_ACCOUNT_EMAIL,
        key: ENV.GOOGLE_PRIVATE_KEY,
        scopes: ['https://www.googleapis.com/auth/spreadsheets'],
      });
      this.sheetsClient = google.sheets({ version: 'v4', auth });
      return this.sheetsClient;
    } catch (err) {
      console.error('[Bookify Sheets] Failed to initialize Google Sheets Auth:', err);
      return null;
    }
  }

  async queueSyncJob(params: {
    entityType: SyncEntity;
    entityId: string;
    targetTab: string;
    payload: Record<string, any>;
  }): Promise<GoogleSheetSyncJobDocument> {
    const job = await GoogleSheetSyncJobModel.create({
      ...params,
      status: 'PENDING',
      attemptCount: 0,
    });

    // Execute background worker
    this.processJob(job._id.toString()).catch((err) => {
      console.warn(`[Bookify Sheets] Job execution failed for ${params.entityId}:`, err);
    });

    return job;
  }

  async processJob(jobId: string): Promise<void> {
    const job = await GoogleSheetSyncJobModel.findById(jobId);
    if (!job) return;

    job.attemptCount += 1;
    job.lastAttemptAt = new Date();

    const client = this.getClient();
    if (!client || !ENV.GOOGLE_SPREADSHEET_ID) {
      // Credentials not yet configured: Mark as pending/mock success in dev to avoid breaking bookings
      job.status = 'PENDING';
      job.errorMessage = 'Google Sheets credentials or Spreadsheet ID not yet configured in .env';
      await job.save();
      console.log(`[Bookify Sheets Mock] Sync skipped for ${job.entityType} ${job.entityId} (Credentials awaiting configuration).`);
      return;
    }

    try {
      const values = [Object.values(job.payload)];
      await client.spreadsheets.values.append({
        spreadsheetId: ENV.GOOGLE_SPREADSHEET_ID,
        range: `${job.targetTab}!A:Z`,
        valueInputOption: 'USER_ENTERED',
        requestBody: { values },
      });

      job.status = 'SUCCESS';
      job.errorMessage = undefined;
      await job.save();
      console.log(`[Bookify Sheets] Successfully synced ${job.entityType} ${job.entityId} to '${job.targetTab}'`);
    } catch (err: any) {
      job.status = 'FAILED';
      job.errorMessage = err.message || 'Unknown Google Sheets API error';
      await job.save();
      console.error(`[Bookify Sheets] Sync failure for ${job.entityId}:`, err);
    }
  }

  async getRecentSyncJobs(): Promise<GoogleSheetSyncJobDocument[]> {
    return GoogleSheetSyncJobModel.find().sort({ createdAt: -1 }).limit(50);
  }
}

export const sheetsService = new SheetsService();

