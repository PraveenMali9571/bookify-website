import { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { ENV } from '../../config/env.js';
import { corsOriginValidator } from '../../config/cors.js';
import { UserRole, IAdminBookingUpdatedEvent } from '@bookify/shared-types';

export const ADMIN_NOTIFICATIONS_ROOM = 'admin:notifications';
export const ADMIN_BOOKINGS_ROOM = 'admin:bookings';
const ALLOWED_ADMIN_ROLES: ReadonlySet<string> = new Set<UserRole>([
  'SUPER_ADMIN',
  'OPERATIONS',
  'PRICING_OFFICER',
  'CONTENT_EDITOR',
]);
const BOOKING_ACCESS_ROLES: ReadonlySet<string> = new Set<UserRole>([
  'SUPER_ADMIN',
  'OPERATIONS',
]);

let ioInstance: SocketIOServer | null = null;

export interface SocketAdminUser {
  id: string;
  email: string;
  role: UserRole;
}

export function initSocketServer(httpServer: HttpServer): SocketIOServer {
  if (ioInstance) return ioInstance;

  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: corsOriginValidator,
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  io.use((socket: Socket, next) => {
    try {
      const authToken =
        (typeof socket.handshake.auth?.token === 'string' && socket.handshake.auth.token) ||
        (typeof socket.handshake.headers?.authorization === 'string' &&
        socket.handshake.headers.authorization.startsWith('Bearer ')
          ? socket.handshake.headers.authorization.slice(7)
          : '');

      if (!authToken) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(authToken, ENV.JWT_SECRET) as any;

      if (decoded?.type === 'CUSTOMER_AUTH') {
        return next(new Error('Access denied: Customer tokens cannot access Admin socket'));
      }

      if (!decoded?.id || !decoded?.role || !ALLOWED_ADMIN_ROLES.has(decoded.role)) {
        return next(new Error('Access denied: Insufficient administrative role'));
      }

      socket.data.user = {
        id: String(decoded.id),
        email: String(decoded.email || ''),
        role: decoded.role as UserRole,
      } satisfies SocketAdminUser;

      return next();
    } catch {
      return next(new Error('Invalid or expired authentication token'));
    }
  });

  io.on('connection', (socket: Socket) => {
    const user = socket.data.user as SocketAdminUser | undefined;
    if (!user) {
      socket.disconnect(true);
      return;
    }

    socket.join(ADMIN_NOTIFICATIONS_ROOM);
    if (BOOKING_ACCESS_ROLES.has(user.role)) {
      socket.join(ADMIN_BOOKINGS_ROOM);
    }
    socket.emit('notification:connected', {
      role: user.role,
      room: ADMIN_NOTIFICATIONS_ROOM,
      bookingUpdatesEnabled: BOOKING_ACCESS_ROLES.has(user.role),
    });
  });

  ioInstance = io;
  return io;
}

export function getSocketServer(): SocketIOServer | null {
  return ioInstance;
}

export function emitAdminNotification(notification: Record<string, any>): void {
  if (!ioInstance) return;
  ioInstance.to(ADMIN_NOTIFICATIONS_ROOM).emit('admin:notification', notification);
}

export function emitAdminCustomerUpdate(payload: {
  action: 'REGISTERED' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
  customerId?: string;
  recordId: string;
  status: string;
}): void {
  if (!ioInstance) return;
  ioInstance.to(ADMIN_NOTIFICATIONS_ROOM).emit('admin:customer_updated', payload);
}

export function emitAdminBookingUpdate(payload: IAdminBookingUpdatedEvent): void {
  if (!ioInstance) return;
  ioInstance.to(ADMIN_BOOKINGS_ROOM).emit('admin:booking_updated', payload);
}

export function closeSocketServer(): void {
  if (ioInstance) {
    ioInstance.close();
    ioInstance = null;
  }
}
