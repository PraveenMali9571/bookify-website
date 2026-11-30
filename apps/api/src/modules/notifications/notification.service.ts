import mongoose from 'mongoose';
import { NotificationModel, NotificationDocument } from './notification.model.js';
import { NotificationType } from '@bookify/shared-types';
import { emitAdminNotification } from './socket.server.js';

export class NotificationService {
  /**
   * Centralized notification creation:
   * 1. Requires persistent MongoDB connection (no RAM-only fallback).
   * 2. Enforces idempotency when eventKey is supplied.
   * 3. Emits Socket.IO event to authorized Admin room ONLY after MongoDB persistence succeeds.
   */
  async createNotification(params: {
    recipientRole: 'ADMIN' | 'CUSTOMER';
    recipientId?: string;
    type: NotificationType;
    title: string;
    message: string;
    relatedEntity: 'Customer' | 'Booking';
    relatedId: string;
    eventKey?: string;
    metadata?: Record<string, any>;
  }): Promise<NotificationDocument | null> {
    if (mongoose.connection.readyState !== 1) {
      throw new Error('Cannot persist notification: MongoDB is disconnected');
    }

    if (params.eventKey) {
      const existing = await NotificationModel.findOne({ eventKey: params.eventKey });
      if (existing) {
        return existing;
      }
    }

    let created: NotificationDocument;
    try {
      created = await NotificationModel.create({
        recipientRole: params.recipientRole,
        recipientId: params.recipientId,
        type: params.type,
        title: params.title,
        message: params.message,
        relatedEntity: params.relatedEntity,
        relatedId: params.relatedId,
        eventKey: params.eventKey,
        metadata: params.metadata,
        isRead: false,
      });
    } catch (err: any) {
      // Handle concurrent duplicate eventKey race idempotently
      if (err?.code === 11000 && params.eventKey) {
        return NotificationModel.findOne({ eventKey: params.eventKey });
      }
      throw err;
    }

    if (created.recipientRole === 'ADMIN') {
      emitAdminNotification({
        _id: created._id.toString(),
        recipientRole: created.recipientRole,
        type: created.type,
        title: created.title,
        message: created.message,
        relatedEntity: created.relatedEntity,
        relatedId: created.relatedId,
        metadata: created.metadata,
        isRead: created.isRead,
        createdAt: created.createdAt,
      });
    }

    return created;
  }

  async getAdminNotifications(query: { isRead?: boolean; limit?: number } = {}): Promise<any[]> {
    if (mongoose.connection.readyState !== 1) {
      throw new Error('Database temporarily unavailable');
    }

    const limit = Math.min(50, Math.max(1, query.limit || 25));
    const filter: Record<string, any> = { recipientRole: 'ADMIN' };
    if (typeof query.isRead === 'boolean') {
      filter.isRead = query.isRead;
    }

    return NotificationModel.find(filter).sort({ createdAt: -1 }).limit(limit);
  }

  async getAdminUnreadCount(): Promise<number> {
    if (mongoose.connection.readyState !== 1) {
      throw new Error('Database temporarily unavailable');
    }

    return NotificationModel.countDocuments({ recipientRole: 'ADMIN', isRead: false });
  }

  async markAsRead(id: string): Promise<boolean> {
    if (mongoose.connection.readyState !== 1) {
      throw new Error('Database temporarily unavailable');
    }

    if (!mongoose.Types.ObjectId.isValid(id)) return false;
    const res = await NotificationModel.findByIdAndUpdate(id, { isRead: true });
    return !!res;
  }

  async markAllAdminAsRead(): Promise<number> {
    if (mongoose.connection.readyState !== 1) {
      throw new Error('Database temporarily unavailable');
    }

    const res = await NotificationModel.updateMany(
      { recipientRole: 'ADMIN', isRead: false },
      { isRead: true }
    );
    return res.modifiedCount;
  }
}

export const notificationService = new NotificationService();
