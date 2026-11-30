import { Request, Response, NextFunction } from 'express';

declare global {
  namespace Express {
    interface Request {
      cookies?: Record<string, string>;
    }
  }
}

/**
 * Lightweight, zero-dependency cookie parser middleware.
 * Safely parses the standard HTTP Cookie header into req.cookies.
 */
export const cookieParserMiddleware = (
  req: Request,
  _res: Response,
  next: NextFunction
): void => {
  if (!req.cookies) {
    req.cookies = {};
    const rawCookie = req.headers.cookie;

    if (rawCookie) {
      const pairs = rawCookie.split(';');
      for (const pair of pairs) {
        const idx = pair.indexOf('=');
        if (idx > -1) {
          const key = pair.slice(0, idx).trim();
          const val = pair.slice(idx + 1).trim();
          if (key) {
            try {
              req.cookies[key] = decodeURIComponent(val);
            } catch {
              req.cookies[key] = val;
            }
          }
        }
      }
    }
  }

  next();
};
