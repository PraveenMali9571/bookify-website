import { Request, Response, NextFunction } from 'express';

// Lightweight in-memory rate limiter per IP
const requestCounts = new Map<string, { count: number; resetAt: number }>();

export const rateLimiter = (maxRequests = 60, windowMs = 60 * 1000) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown-ip';
    const now = Date.now();
    const entry = requestCounts.get(ip);

    if (!entry || now > entry.resetAt) {
      requestCounts.set(ip, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }

    if (entry.count >= maxRequests) {
      res.status(429).json({
        success: false,
        error: 'Too many requests. Please wait before attempting again.',
      });
      return;
    }

    entry.count += 1;
    next();
  };
};

