import mongoose, { Schema, Document } from 'mongoose';
import { IDailyCounter } from '@bookify/shared-types';

export interface DailyCounterDocument extends Omit<IDailyCounter, '_id'>, Document {}

const DailyCounterSchema = new Schema<DailyCounterDocument>(
  {
    scope: { type: String, required: true, trim: true },
    dateKey: { type: String, required: true, trim: true },
    ownerKey: { type: String, required: true, trim: true },
    seq: { type: Number, required: true, default: 0 },
  },
  { timestamps: true, bufferCommands: false }
);

// Compound unique index ensuring absolute concurrency safety
DailyCounterSchema.index({ scope: 1, dateKey: 1, ownerKey: 1 }, { unique: true });

export const DailyCounterModel = mongoose.model<DailyCounterDocument>('DailyCounter', DailyCounterSchema);
