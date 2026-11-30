/**
 * Unified Customer Identity and Parcel/Bag ID Utilities
 *
 * Formats:
 * - Permanent Customer Code:
 *     1st customer with normalized first name: CHETAN
 *     2nd+: CHETAN-A1 .. CHETAN-Z9, then CHETAN-A10 .. CHETAN-Z99, then CHETAN-X<BASE36>
 * - Human-Readable Login ID:
 *     <CUSTOMER_CODE>-<NUMERIC_SEQ>, e.g. CHETAN-000001, CHETAN-A1-000002
 * - Unified Parcel / Bag ID:
 *     <CUSTOMER_CODE>-<DDMMYY>-<SERIAL>, e.g. CHETAN-271126-001, CHETAN-271126-1000
 */

const MAX_NORMALIZED_FIRST_NAME_LENGTH = 24;
const SUPPORTED_MIN_YEAR = 2000;
const SUPPORTED_MAX_YEAR = 2099;

/**
 * Escapes special RegExp characters in user-supplied search strings.
 */
export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Normalizes a customer's full name to extract a deterministic, human-readable
 * first-name identity token.
 *
 * - Applies Unicode NFKC normalization.
 * - Splits on whitespace and strips punctuation while preserving Unicode letters (e.g. Hindi).
 * - Uppercases Latin letters cleanly.
 * - Rejects empty or punctuation-only names instead of collapsing them to a shared default.
 */
export function normalizeCustomerFirstName(fullName: string): string {
  if (typeof fullName !== 'string') {
    throw new Error('Full name is required for customer identity allocation.');
  }

  const normalized = fullName.normalize('NFKC').trim();
  if (!normalized) {
    throw new Error('Full name cannot be empty.');
  }

  const tokens = normalized.split(/\s+/);
  for (const token of tokens) {
    // Keep Unicode letters (\p{L}), combining marks (\p{M}), and numbers (\p{N}); strip punctuation/symbols
    const cleaned = token.replace(/[^\p{L}\p{M}\p{N}]/gu, '');
    if (cleaned.length > 0) {
      const upper = cleaned.toUpperCase();
      return upper.slice(0, MAX_NORMALIZED_FIRST_NAME_LENGTH);
    }
  }

  throw new Error('Full name must contain at least one letter or digit to generate a customer code.');
}

/**
 * Formats a 1-based sequence number into a suffix:
 * - 1 -> "" (first customer gets bare normalized name)
 * - 2..235 -> "-A1" .. "-Z9" (26 letters * 9 digits = 234 two-char suffixes)
 * - 236..2575 -> "-A10" .. "-Z99" (26 letters * 90 two-digit suffixes = 2,340 suffixes)
 * - 2576+ -> "-X<BASE36>" (unbounded fallback)
 */
export function formatCustomerCodeSuffix(sequenceNumber: number): string {
  if (!Number.isInteger(sequenceNumber) || sequenceNumber < 1) {
    throw new Error(`Invalid customer name sequence number: ${sequenceNumber}`);
  }

  if (sequenceNumber === 1) {
    return '';
  }

  const offset = sequenceNumber - 2; // 0-based
  const tier1Count = 26 * 9; // 234 (A1..Z9)

  if (offset < tier1Count) {
    const letter = String.fromCharCode(65 + Math.floor(offset / 9));
    const digit = (offset % 9) + 1;
    return `-${letter}${digit}`;
  }

  const tier2Offset = offset - tier1Count;
  const tier2Count = 26 * 90; // 2,340 (A10..Z99)

  if (tier2Offset < tier2Count) {
    const letter = String.fromCharCode(65 + Math.floor(tier2Offset / 90));
    const num = (tier2Offset % 90) + 10;
    return `-${letter}${num}`;
  }

  const overflow = tier2Offset - tier2Count + 1;
  return `-X${overflow.toString(36).toUpperCase()}`;
}

export function buildCustomerCode(normalizedFirstName: string, sequenceNumber: number): string {
  return `${normalizedFirstName}${formatCustomerCodeSuffix(sequenceNumber)}`;
}

/**
 * Extracts the 6-digit (or wider) numeric sequence from BK-CUS-000001.
 */
export function extractNumericCustomerSeq(customerId: string): string {
  const match = String(customerId || '').match(/(\d+)$/);
  if (!match) {
    throw new Error(`Cannot extract numeric sequence from customerId: ${customerId}`);
  }
  return match[1].padStart(6, '0');
}

/**
 * Builds the human-readable login alias: CUSTOMER_CODE-NUMERIC_SEQ
 * Example: CHETAN-000001, CHETAN-A1-000002
 */
export function buildCustomerLoginId(customerCode: string, customerId: string): string {
  const numericSeq = extractNumericCustomerSeq(customerId);
  return `${customerCode}-${numericSeq}`;
}

/**
 * Converts an ISO IST dateKey (YYYY-MM-DD) into DDMMYY, enforcing the supported
 * 2000-2099 year range to prevent silent annual/century collisions.
 */
export function formatIstDateToDdmmyy(dateKey: string): string {
  const match = String(dateKey || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) {
    throw new Error(`Invalid IST dateKey format (expected YYYY-MM-DD): ${dateKey}`);
  }

  const yearNum = parseInt(match[1], 10);
  const monthNum = parseInt(match[2], 10);
  const dayNum = parseInt(match[3], 10);

  if (yearNum < SUPPORTED_MIN_YEAR || yearNum > SUPPORTED_MAX_YEAR) {
    throw new Error(
      `Booking date year ${yearNum} is outside supported DDMMYY range (${SUPPORTED_MIN_YEAR}-${SUPPORTED_MAX_YEAR}).`
    );
  }
  if (monthNum < 1 || monthNum > 12 || dayNum < 1 || dayNum > 31) {
    throw new Error(`Invalid calendar date in dateKey: ${dateKey}`);
  }

  const yy = match[1].slice(-2);
  return `${match[3]}${match[2]}${yy}`;
}

/**
 * Formats daily serial as 3-digit zero-padded up to 999, and full integer string above 999
 * (e.g., 1 -> "001", 999 -> "999", 1000 -> "1000").
 */
export function formatDailySerial(dailySerial: number): string {
  if (!Number.isInteger(dailySerial) || dailySerial < 1) {
    throw new Error(`Invalid daily serial number: ${dailySerial}`);
  }
  return dailySerial < 1000 ? String(dailySerial).padStart(3, '0') : String(dailySerial);
}

/**
 * Builds the unified Parcel / Bag ID: CUSTOMER_CODE-DDMMYY-DAILY_SERIAL
 * Example: CHETAN-A1-271126-003
 */
export function buildUnifiedParcelId(
  customerCode: string,
  dateKey: string,
  dailySerial: number
): string {
  const cleanCode = String(customerCode || '').trim();
  if (!cleanCode) {
    throw new Error('Customer code is required to build unified Parcel/Bag ID.');
  }
  const ddmmyy = formatIstDateToDdmmyy(dateKey);
  const serialStr = formatDailySerial(dailySerial);
  return `${cleanCode}-${ddmmyy}-${serialStr}`;
}
