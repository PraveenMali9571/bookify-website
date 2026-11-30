import { Request, Response, NextFunction } from 'express';
import { ENV } from '../config/env.js';

const ALLOWED_ORIGINS = new Set(
  [ENV.CORS_ORIGIN, 'http://localhost:3000', 'http://127.0.0.1:3000'].filter(Boolean)
);

/**
 * Origin/Referer CSRF check for cookie-authenticated state-changing endpoints.
 * Non-browser API clients without Origin/Referer (e.g. curl/tests) are permitted
 * when Bearer auth or direct API calls are used; browser cross-site requests are blocked.
 */
export function verifyCsrfOrigin(req: Request, res: Response, next: NextFunction): void {
  const origin = req.headers.origin;
  const referer = req.headers.referer;

  if (origin) {
    if (!ALLOWED_ORIGINS.has(origin)) {
      res.status(403).json({
        success: false,
        error: 'CSRF check failed: untrusted request origin.',
      });
      return;
    }
    return next();
  }

  if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      if (!ALLOWED_ORIGINS.has(refOrigin)) {
        res.status(403).json({
          success: false,
          error: 'CSRF check failed: untrusted request referer.',
        });
        return;
      }
    } catch {
      res.status(403).json({
        success: false,
        error: 'CSRF check failed: malformed referer.',
      });
      return;
    }
  }

  next();
}
