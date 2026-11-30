import { google, sheets_v4 } from 'googleapis';
import mongoose, { Schema, Document } from 'mongoose';
import { ENV } from '../../config/env.js';
import { IGoogleSheetSyncJob, SyncEntity } from '@bookify/shared-types';
import { CustomerModel } from '../customers/customer.model.js';

export type SyncOperation = 'APPEND' | 'UPSERT_CUSTOMER' | 'APPEND_STATUS_HISTORY';

export interface GoogleSheetSyncJobDocument extends Omit<IGoogleSheetSyncJob, '_id'>, Document {
  operation: SyncOperation;
  nextRetryAt?: Date;
  maxAttempts: number;
}

const GoogleSheetSyncJobSchema = new Schema<GoogleSheetSyncJobDocument>(
  {
    entityType: { type: String, required: true },
    entityId: { type: String, required: true, index: true },
    targetTab: { type: String, required: true },
    operation: {
      type: String,
      enum: ['APPEND', 'UPSERT_CUSTOMER', 'APPEND_STATUS_HISTORY'],
      default: 'APPEND',
    },
    status: { type: String, enum: ['PENDING', 'SUCCESS', 'FAILED'], default: 'PENDING', index: true },
    attemptCount: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 5 },
    lastAttemptAt: { type: Date },
    nextRetryAt: { type: Date, default: Date.now, index: true },
    errorMessage: { type: String },
    payload: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

GoogleSheetSyncJobSchema.index({ entityId: 1, targetTab: 1 });
GoogleSheetSyncJobSchema.index({ status: 1, nextRetryAt: 1 });

export const GoogleSheetSyncJobModel = mongoose.model<GoogleSheetSyncJobDocument>(
  'GoogleSheetSyncJob',
  GoogleSheetSyncJobSchema
);

export const CUSTOMER_REGISTRATIONS_HEADERS = [
  'MongoDB Record ID',
  'Customer ID',
  'Registration Date',
  'Full Name',
  'Mobile Number',
  'Email',
  'Date of Birth',
  'Address Line 1',
  'Address Line 2',
  'Landmark',
  'City',
  'State',
  'PIN Code',
  'Current Registration Status',
  'Status Updated At',
  'Approved/Rejected By',
  'Spreadsheet Sync Status',
  'Last Synced At',
  'Customer Code',
  'Login ID',
];

export const STATUS_HISTORY_HEADERS = [
  'Event ID',
  'MongoDB Record ID',
  'Customer ID',
  'Previous Status',
  'New Status',
  'Changed At',
  'Changed By',
  'Reason',
];

export class SheetsService {
  private sheetsClient: sheets_v4.Sheets | null = null;
  private initializedTabs = new Set<string>();
  private inFlightKeys = new Map<string, Promise<void>>();
  private workerTimer: NodeJS.Timeout | null = null;

  private getClient(): sheets_v4.Sheets | null {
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
    } catch (err: any) {
      console.error('[Bookify Sheets] Failed to initialize Google Sheets Auth:', err?.message || err);
      return null;
    }
  }

  private async runWithKeyLock(lockKey: string, fn: () => Promise<void>): Promise<void> {
    const prev = this.inFlightKeys.get(lockKey) || Promise.resolve();
    const next = prev.then(fn, fn);
    this.inFlightKeys.set(lockKey, next);
    try {
      await next;
    } finally {
      if (this.inFlightKeys.get(lockKey) === next) {
        this.inFlightKeys.delete(lockKey);
      }
    }
  }

  private async ensureTabAndHeaders(
    client: sheets_v4.Sheets,
    spreadsheetId: string,
    tabName: string,
    headers: string[]
  ): Promise<void> {
    const cacheKey = `${spreadsheetId}:${tabName}`;
    if (this.initializedTabs.has(cacheKey)) return;

    const meta = await client.spreadsheets.get({ spreadsheetId });
    const existingSheets = meta.data.sheets || [];
    const tabExists = existingSheets.some((s) => s.properties?.title === tabName);

    if (!tabExists) {
      await client.spreadsheets.batchUpdate({
        spreadsheetId,
        requestBody: {
          requests: [{ addSheet: { properties: { title: tabName } } }],
        },
      });
    }

    const headerRange = `'${tabName}'!A1:${String.fromCharCode(64 + headers.length)}1`;
    const headerRes = await client.spreadsheets.values.get({
      spreadsheetId,
      range: headerRange,
    });

    const firstRow = headerRes.data.values?.[0] || [];
    if (firstRow.length === 0) {
      await client.spreadsheets.values.update({
        spreadsheetId,
        range: headerRange,
        valueInputOption: 'RAW',
        requestBody: { values: [headers] },
      });
    }

    this.initializedTabs.add(cacheKey);
  }

  private async upsertCustomerRow(
    client: sheets_v4.Sheets,
    spreadsheetId: string,
    tabName: string,
    payload: Record<string, any>
  ): Promise<void> {
    await this.ensureTabAndHeaders(client, spreadsheetId, tabName, CUSTOMER_REGISTRATIONS_HEADERS);

    const recordId = String(payload.recordId || '');
    if (!recordId) throw new Error('Missing MongoDB recordId for customer upsert');

    const nowIso = new Date().toISOString();
    const rowValues = [
      recordId,
      payload.customerId || 'PENDING',
      payload.registrationDate || '',
      payload.fullName || '',
      payload.mobile || '',
      payload.email || '',
      payload.dob || '',
      payload.addressLine1 || '',
      payload.addressLine2 || '',
      payload.landmark || '',
      payload.city || '',
      payload.state || '',
      payload.pincode || '',
      payload.status || 'PENDING_APPROVAL',
      payload.statusUpdatedAt || nowIso,
      payload.actionBy || '',
      'SYNCED',
      nowIso,
      payload.customerCode || '',
      payload.loginId || '',
    ];

    const colARes = await client.spreadsheets.values.get({
      spreadsheetId,
      range: `'${tabName}'!A:A`,
    });
    const colA = colARes.data.values || [];
    const existingRowIndex = colA.findIndex((row, idx) => idx > 0 && row[0] === recordId);

    if (existingRowIndex !== -1) {
      const sheetRowNumber = existingRowIndex + 1;
      await client.spreadsheets.values.update({
        spreadsheetId,
        range: `'${tabName}'!A${sheetRowNumber}:T${sheetRowNumber}`,
        valueInputOption: 'USER_ENTERED',
        requestBody: { values: [rowValues] },
      });
    } else {
      await client.spreadsheets.values.append({
        spreadsheetId,
        range: `'${tabName}'!A:T`,
        valueInputOption: 'USER_ENTERED',
        insertDataOption: 'INSERT_ROWS',
        requestBody: { values: [rowValues] },
      });
    }
  }

  private async appendStatusHistoryRow(
    client: sheets_v4.Sheets,
    spreadsheetId: string,
    tabName: string,
    eventId: string,
    payload: Record<string, any>
  ): Promise<void> {
    await this.ensureTabAndHeaders(client, spreadsheetId, tabName, STATUS_HISTORY_HEADERS);

    const colARes = await client.spreadsheets.values.get({
      spreadsheetId,
      range: `'${tabName}'!A:A`,
    });
    const colA = colARes.data.values || [];
    const alreadyExists = colA.some((row, idx) => idx > 0 && row[0] === eventId);
    if (alreadyExists) {
      return; // Idempotent: event already recorded
    }

    const rowValues = [
      eventId,
      payload.recordId || '',
      payload.customerId || 'PENDING',
      payload.previousStatus || 'NONE',
      payload.newStatus || '',
      payload.changedAt || new Date().toISOString(),
      payload.changedBy || '',
      payload.reason || '',
    ];

    await client.spreadsheets.values.append({
      spreadsheetId,
      range: `'${tabName}'!A:H`,
      valueInputOption: 'USER_ENTERED',
      insertDataOption: 'INSERT_ROWS',
      requestBody: { values: [rowValues] },
    });
  }

  async createSyncJobDocument(
    params: {
      entityType: SyncEntity;
      entityId: string;
      targetTab: string;
      operation?: SyncOperation;
      payload: Record<string, any>;
    },
    session?: mongoose.ClientSession
  ): Promise<GoogleSheetSyncJobDocument> {
    const doc = new GoogleSheetSyncJobModel({
      ...params,
      operation: params.operation || 'APPEND',
      status: 'PENDING',
      attemptCount: 0,
      maxAttempts: 5,
      nextRetryAt: new Date(),
    });
    return doc.save({ session });
  }

  async queueSyncJob(params: {
    entityType: SyncEntity;
    entityId: string;
    targetTab: string;
    operation?: SyncOperation;
    payload: Record<string, any>;
  }): Promise<GoogleSheetSyncJobDocument> {
    const job = await this.createSyncJobDocument(params);

    this.processJob(job._id.toString()).catch((err) => {
      console.warn(`[Bookify Sheets] Job execution failed for ${params.entityId}:`, err?.message || err);
    });

    return job;
  }

  async processJob(jobId: string): Promise<void> {
    const job = await GoogleSheetSyncJobModel.findById(jobId);
    if (!job || job.status === 'SUCCESS') return;

    const lockKey = `${job.targetTab}:${job.entityId}`;
    await this.runWithKeyLock(lockKey, async () => {
      const freshJob = await GoogleSheetSyncJobModel.findById(jobId);
      if (!freshJob || freshJob.status === 'SUCCESS') return;

      freshJob.attemptCount += 1;
      freshJob.lastAttemptAt = new Date();

      const client = this.getClient();
      if (!client || !ENV.GOOGLE_SPREADSHEET_ID) {
        const backoffMs = 30_000 * Math.pow(2, Math.min(freshJob.attemptCount - 1, 5));
        freshJob.status = 'PENDING';
        freshJob.nextRetryAt = new Date(Date.now() + backoffMs);
        freshJob.errorMessage = 'Google Sheets credentials or Spreadsheet ID not configured';
        await freshJob.save();
        return;
      }

      try {
        if (freshJob.operation === 'UPSERT_CUSTOMER') {
          await this.upsertCustomerRow(
            client,
            ENV.GOOGLE_SPREADSHEET_ID,
            freshJob.targetTab,
            freshJob.payload
          );
          if (mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(freshJob.entityId)) {
            await CustomerModel.findByIdAndUpdate(freshJob.entityId, {
              sheetsSyncStatus: 'SYNCED',
              lastSyncedAt: new Date(),
            });
          }
        } else if (freshJob.operation === 'APPEND_STATUS_HISTORY') {
          await this.appendStatusHistoryRow(
            client,
            ENV.GOOGLE_SPREADSHEET_ID,
            freshJob.targetTab,
            freshJob._id.toString(),
            freshJob.payload
          );
        } else {
          const values = [Object.values(freshJob.payload)];
          await client.spreadsheets.values.append({
            spreadsheetId: ENV.GOOGLE_SPREADSHEET_ID,
            range: `${freshJob.targetTab}!A:Z`,
            valueInputOption: 'USER_ENTERED',
            requestBody: { values },
          });
        }

        freshJob.status = 'SUCCESS';
        freshJob.errorMessage = undefined;
        await freshJob.save();
        console.log(
          `[Bookify Sheets] Synced ${freshJob.entityType} (${freshJob.operation}) ${freshJob.entityId} to '${freshJob.targetTab}'`
        );
      } catch (err: any) {
        const backoffMs = 30_000 * Math.pow(2, Math.min(freshJob.attemptCount - 1, 5));
        freshJob.status = 'FAILED';
        freshJob.nextRetryAt = new Date(Date.now() + backoffMs);
        freshJob.errorMessage = err?.message || 'Unknown Google Sheets API error';
        await freshJob.save();

        if (
          freshJob.operation === 'UPSERT_CUSTOMER' &&
          mongoose.connection.readyState === 1 &&
          mongoose.Types.ObjectId.isValid(freshJob.entityId)
        ) {
          await CustomerModel.findByIdAndUpdate(freshJob.entityId, {
            sheetsSyncStatus: 'FAILED',
          });
        }
        console.error(`[Bookify Sheets] Sync failure for ${freshJob.entityId}:`, err?.message || err);
      }
    });
  }

  async processPendingJobs(limit = 20): Promise<number> {
    if (mongoose.connection.readyState !== 1) return 0;

    const now = new Date();
    const jobs = await GoogleSheetSyncJobModel.find({
      status: { $in: ['PENDING', 'FAILED'] },
      $expr: { $lt: ['$attemptCount', '$maxAttempts'] },
      $or: [{ nextRetryAt: { $lte: now } }, { nextRetryAt: { $exists: false } }],
    })
      .sort({ createdAt: 1 })
      .limit(limit);

    for (const job of jobs) {
      await this.processJob(job._id.toString());
    }

    return jobs.length;
  }

  startSyncWorker(intervalMs = 30_000): void {
    if (this.workerTimer) return;

    this.processPendingJobs().catch((err) => {
      console.warn('[Bookify Sheets] Initial outbox recovery failed:', err?.message || err);
    });

    this.workerTimer = setInterval(() => {
      this.processPendingJobs().catch((err) => {
        console.warn('[Bookify Sheets] Scheduled outbox retry failed:', err?.message || err);
      });
    }, intervalMs);

    if (typeof this.workerTimer.unref === 'function') {
      this.workerTimer.unref();
    }
  }

  stopSyncWorker(): void {
    if (this.workerTimer) {
      clearInterval(this.workerTimer);
      this.workerTimer = null;
    }
  }

  async getRecentSyncJobs(): Promise<GoogleSheetSyncJobDocument[]> {
    return GoogleSheetSyncJobModel.find().sort({ createdAt: -1 }).limit(50);
  }
}

export const sheetsService = new SheetsService();
