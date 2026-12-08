import { ENV } from './env.js';

const configuredOrigins = (ENV.CORS_ORIGIN || '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const STATIC_ALLOWED_ORIGINS = new Set([
  ...configuredOrigins,
  'http://localhost:3000',
  'http://127.0.0.1:3000',
]);

const LOCAL_DEV_ORIGIN_REGEX = /^http:\/\/(localhost|127\.0\.0\.1)(:\d{2,5})?$/;

/**
 * Checks whether an HTTP Origin is permitted for CORS, Socket.IO, and CSRF checks.
 * In non-production environments, any local localhost/127.0.0.1 port (e.g. :3001) is allowed.
 */
export function isAllowedOrigin(origin?: string): boolean {
  if (!origin) return false;
  if (STATIC_ALLOWED_ORIGINS.has(origin)) return true;
  if (ENV.NODE_ENV !== 'production' && LOCAL_DEV_ORIGIN_REGEX.test(origin)) {
    return true;
  }
  return false;
}

export function corsOriginValidator(
  origin: string | undefined,
  callback: (err: Error | null, allow?: boolean) => void
): void {
  // Allow non-browser requests with no Origin header (curl, server-to-server, tests)
  if (!origin) {
    callback(null, true);
    return;
  }
  if (isAllowedOrigin(origin)) {
    callback(null, true);
    return;
  }
  const err = new Error(`CORS policy: origin ${origin} is not allowed`) as Error & {
    statusCode?: number;
  };
  err.statusCode = 403;
  callback(err);
}
