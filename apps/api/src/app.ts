import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { ENV } from './config/env.js';
import { corsOriginValidator } from './config/cors.js';
import { errorHandler } from './middleware/errorHandler.middleware.js';

declare global {
  namespace Express {
    interface Request {
      cookies?: Record<string, string>;
    }
  }
}

// Import Route Handlers
import authRoutes from './modules/auth/auth.routes.js';
import bookingRoutes from './modules/bookings/booking.routes.js';
import pricingRoutes from './modules/pricing/pricing.routes.js';
import leadRoutes from './modules/leads/lead.routes.js';
import documentRoutes from './modules/documents/document.routes.js';
import blogRoutes from './modules/blogs/blog.routes.js';
import sheetRoutes from './modules/sheets/sheets.routes.js';
import customerRoutes from './modules/customers/customer.routes.js';
import notificationRoutes from './modules/notifications/notification.routes.js';
import indiaPostRoutes from './modules/india-post/india-post.routes.js';
import trackingRoutes from './modules/tracking/tracking.routes.js';

export function createApp(): Express {
  const app = express();

  // Security & HTTP Middleware
  app.use(helmet());
  app.use(
    cors({
      origin: corsOriginValidator,
      credentials: true,
    })
  );

  // Native Cookie Parser Middleware (Zero external dependencies)
  app.use((req: Request, _res: Response, next: NextFunction) => {
    if (!req.cookies) {
      req.cookies = {};
      const cookieHeader = req.headers.cookie;
      if (cookieHeader) {
        cookieHeader.split(';').forEach((cookie) => {
          const parts = cookie.split('=');
          const key = parts[0]?.trim();
          if (key) {
            req.cookies![key] = decodeURIComponent(parts.slice(1).join('='));
          }
        });
      }
    }
    next();
  });
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));

  if (ENV.NODE_ENV !== 'test') {
    app.use(morgan('dev'));
  }

  // Health check endpoint
  app.get('/health', (req: Request, res: Response) => {
    res.status(200).json({
      status: 'UP',
      service: 'Bookify REST API',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
    });
  });

  // REST API v1 Routing
  const apiV1 = express.Router();
  apiV1.use('/auth', authRoutes);
  apiV1.use('/bookings', bookingRoutes);
  apiV1.use('/pricing', pricingRoutes); // Admin-only protected
  apiV1.use('/leads', leadRoutes);
  apiV1.use('/documents', documentRoutes);
  apiV1.use('/blogs', blogRoutes);
  apiV1.use('/sheets', sheetRoutes);
  apiV1.use('/customers', customerRoutes);
  apiV1.use('/notifications', notificationRoutes);
  apiV1.use('/india-post', indiaPostRoutes);
  apiV1.use('/tracking', trackingRoutes);

  app.use(ENV.API_PREFIX, apiV1);

  // 404 Handler
  app.use((req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      error: `Endpoint not found: [${req.method}] ${req.originalUrl}`,
    });
  });

  // Global Error Handler
  app.use(errorHandler);

  return app;
}

