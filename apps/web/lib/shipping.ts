/**
 * Bookify Shipping & Pricing utility helpers
 */
export function volumetricWeightKg(
  lengthCm: number,
  widthCm: number,
  heightCm: number,
  divisor = 5000
) {
  if (divisor <= 0) return 0;
  return (lengthCm * widthCm * heightCm) / divisor;
}

export function chargeableWeightKg(actualKg: number, volumetricKg: number) {
  return Math.max(actualKg, volumetricKg);
}

/**
 * Standard Bookify Booking ID format: BKF-YYYYMMDD-XXXXXX
 */
export function formatBookingId(date: Date = new Date(), suffix?: string) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const randomSuffix = suffix || Math.random().toString(36).slice(2, 8).toUpperCase();
  return `BKF-${y}${m}${d}-${randomSuffix.padEnd(6, '0').slice(0, 6)}`;
}

export const CONTACT_NUMBERS = ['9571612594', '9166882968', '9079608692', '8233603092'] as const;

export function whatsappLink(number: string, message = 'Hello Bookify, I need help with shipping.') {
  return `https://wa.me/91${number}?text=${encodeURIComponent(message)}`;
}

