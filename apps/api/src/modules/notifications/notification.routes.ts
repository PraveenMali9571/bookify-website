import { Router, Request, Response } from 'express';
import { notificationService } from './notification.service.js';
import { authenticateJwt } from '../../middleware/auth.middleware.js';
import { requireRole } from '../../middleware/rbac.middleware.js';
import { sendSuccess, sendError } from '../../shared/utils/response.util.js';

import { UserRole } from '@bookify/shared-types';

const router = Router();
const ADMIN_ROLES: UserRole[] = ['SUPER_ADMIN', 'OPERATIONS', 'PRICING_OFFICER', 'CONTENT_EDITOR'];

// GET /api/v1/notifications
router.get('/', authenticateJwt, requireRole([...ADMIN_ROLES]), async (req: Request, res: Response) => {
  try {
    const isReadQuery = req.query.isRead !== undefined ? req.query.isRead === 'true' : undefined;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 25;
    const notifications = await notificationService.getAdminNotifications({ isRead: isReadQuery, limit });
    sendSuccess(res, notifications, 'Notifications retrieved');
  } catch (err: any) {
    const status = String(err?.message || '').includes('unavailable') ? 503 : 500;
    sendError(res, err.message || 'Failed to fetch notifications', status);
  }
});

// GET /api/v1/notifications/unread-count
router.get('/unread-count', authenticateJwt, requireRole([...ADMIN_ROLES]), async (req: Request, res: Response) => {
  try {
    const unreadCount = await notificationService.getAdminUnreadCount();
    sendSuccess(res, { unreadCount }, 'Unread count retrieved');
  } catch (err: any) {
    const status = String(err?.message || '').includes('unavailable') ? 503 : 500;
    sendError(res, err.message || 'Failed to fetch unread count', status);
  }
});

// PATCH /api/v1/notifications/mark-all-read
router.patch('/mark-all-read', authenticateJwt, requireRole([...ADMIN_ROLES]), async (req: Request, res: Response) => {
  try {
    const count = await notificationService.markAllAdminAsRead();
    sendSuccess(res, { count }, `Marked ${count} notifications as read`);
  } catch (err: any) {
    const status = String(err?.message || '').includes('unavailable') ? 503 : 500;
    sendError(res, err.message || 'Failed to update notifications', status);
  }
});

// PATCH /api/v1/notifications/:id/read
router.patch('/:id/read', authenticateJwt, requireRole([...ADMIN_ROLES]), async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const success = await notificationService.markAsRead(id);
    if (!success) {
      sendError(res, 'Notification not found', 404);
      return;
    }
    sendSuccess(res, { id, isRead: true }, 'Notification marked as read');
  } catch (err: any) {
    const status = String(err?.message || '').includes('unavailable') ? 503 : 500;
    sendError(res, err.message || 'Failed to update notification', 500);
  }
});

export default router;
