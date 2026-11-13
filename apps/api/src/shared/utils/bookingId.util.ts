import crypto from 'crypto';

/**
 * Generates a unique, non-colliding Booking Reference ID in format:
 * BKF-YYYYMMDD-XXXXXX (e.g. BKF-20261113-A8F29C)
 */
export function generateBookingId(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const dateSegment = `${year}${month}${day}`;

  const randomHex = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `BKF-${dateSegment}-${randomHex}`;
}

export function generateLeadId(): string {
  const now = new Date();
  const dateSegment = now.toISOString().slice(0, 10).replace(/-/g, '');
  const randomHex = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `LEAD-${dateSegment}-${randomHex}`;
}

