import mongoose, { Schema, Document } from 'mongoose';
import { INotification } from '@bookify/shared-types';

export interface NotificationDocument extends Omit<INotification, '_id'>, Document {}

const NotificationSchema = new Schema<NotificationDocument>(
  {
    recipientRole: { type: String, enum: ['ADMIN', 'CUSTOMER'], required: true, index: true },
    recipientId: { type: String, index: true },
    type: {
      type: String,
      enum: [
        'NEW_REGISTRATION',
        'ACCOUNT_APPROVED',
        'ACCOUNT_REJECTED',
        'ACCOUNT_SUSPENDED',
        'BOOKING_CREATED',
        'PAYMENT_RECEIVED',
      ],
      required: true,
    },
    title: { type: String, required: true, trim: true },
    message: { type: String, required: true, trim: true },
    relatedEntity: { type: String, enum: ['Customer', 'Booking'], required: true },
    relatedId: { type: String, required: true },
    eventKey: { type: String, trim: true },
    metadata: { type: Schema.Types.Mixed },
    isRead: { type: Boolean, default: false, index: true },
  },
  { timestamps: true, bufferCommands: false }
);

NotificationSchema.index({ recipientRole: 1, isRead: 1, createdAt: -1 });
NotificationSchema.index({ recipientId: 1, isRead: 1, createdAt: -1 });
NotificationSchema.index({ eventKey: 1 }, { unique: true, sparse: true });

export const NotificationModel = mongoose.model<NotificationDocument>('Notification', NotificationSchema);
