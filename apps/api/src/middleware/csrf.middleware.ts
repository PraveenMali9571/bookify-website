import { Request, Response, NextFunction } from 'express';
import { isAllowedOrigin } from '../config/cors.js';

/**
 * Origin/Referer CSRF check for cookie-authenticated state-changing endpoints.
 * Non-browser API clients without Origin/Referer (e.g. curl/tests) are permitted
 * when Bearer auth or direct API calls are used; browser cross-site requests are blocked.
 */
export function verifyCsrfOrigin(req: Request, res: Response, next: NextFunction): void {
  const origin = req.headers.origin;
  const referer = req.headers.referer;

  if (origin) {
    if (!isAllowedOrigin(origin)) {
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
      if (!isAllowedOrigin(refOrigin)) {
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
