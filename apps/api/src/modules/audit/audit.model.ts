import mongoose, { Schema, Document } from 'mongoose';
import { IAuditLog } from '@bookify/shared-types';

export interface AuditLogDocument extends Omit<IAuditLog, '_id'>, Document {}

const AuditLogSchema = new Schema<AuditLogDocument>(
  {
    action: { type: String, required: true },
    performedBy: { type: String, required: true },
    userEmail: { type: String },
    targetEntity: { type: String, required: true },
    targetId: { type: String },
    changes: { type: Schema.Types.Mixed },
    ipAddress: { type: String },
    userAgent: { type: String },
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

AuditLogSchema.index({ targetEntity: 1, targetId: 1 });
AuditLogSchema.index({ performedBy: 1 });
AuditLogSchema.index({ timestamp: -1 });

export const AuditLogModel = mongoose.model<AuditLogDocument>('AuditLog', AuditLogSchema);

export async function logAuditEvent(params: {
  action: string;
  performedBy: string;
  userEmail?: string;
  targetEntity: string;
  targetId?: string;
  changes?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
}): Promise<void> {
  try {
    if (mongoose.connection.readyState !== 1) {
      console.log(`[Bookify Audit (Dev)] ${params.action} by ${params.userEmail || params.performedBy}`);
      return;
    }
    await AuditLogModel.create({
      ...params,
      timestamp: new Date(),
    });
  } catch (err) {
    console.error('[Bookify Audit] Failed to record audit log:', err);
  }
}

