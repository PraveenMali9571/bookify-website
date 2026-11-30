# 30. Unified Customer Identity & Parcel/Bag ID System Implementation

## 1. Overview
Implemented an end-to-end **Unified Customer Identity and Parcel/Bag ID System** across shared packages, backend API, MongoDB schemas/indexes, migration tooling, Excel/Google Sheets exports, and the Next.js Customer & Admin portals, plus a responsive **2x2 mobile grid** on the Customer Registration form.

## 2. Permanent Customer Identity Allocation
- **Shared Utility:** [`apps/api/src/shared/utils/identity.util.ts`](../apps/api/src/shared/utils/identity.util.ts)
  - `normalizeCustomerFirstName(fullName)`: NFKC Unicode normalization, extracts first token with letters/combining marks/digits (`\p{L}\p{M}\p{N}`), uppercases ASCII, caps at 24 chars, throws on empty/punctuation-only names.
  - `formatCustomerCodeSuffix(sequenceNumber)` & `buildCustomerCode(...)`: `1 -> ""`, `2..235 -> -A1..-Z9`, `236..2575 -> -A10..-Z99`, `2576+ -> -X<BASE36>`.
  - `buildCustomerLoginId(customerCode, customerId)`: `<CUSTOMER_CODE>-<6-DIGIT-SEQ>` (e.g., `CHETAN-000001`, `CHETAN-A1-000002`).
- **Atomic Counter:** [`apps/api/src/modules/counters/counter.service.ts`](../apps/api/src/modules/counters/counter.service.ts) (`allocateNameSequence`) using `DailyCounterModel` (`scope: 'CUSTOMER_NAME_SEQUENCE'`, `dateKey: 'ALL_TIME'`, `ownerKey: 'NAME:<FIRST>'`).
- **Schema & Indexes:** [`apps/api/src/modules/customers/customer.model.ts`](../apps/api/src/modules/customers/customer.model.ts)
  - Added `customerCode`, `normalizedFirstName`, `loginId`, `identityVersion` (`Number`, default `1`).
  - Added partial unique indexes on `customerCode` and `loginId`, plus index on `normalizedFirstName`.
- **Registration, Approval & Login:** [`apps/api/src/modules/customers/customer.service.ts`](../apps/api/src/modules/customers/customer.service.ts)
  - `register()` allocates `customerId`, `customerCode`, `normalizedFirstName`, and `loginId` immediately in `PENDING_APPROVAL` status with bounded retry on `E11000` identity collisions.
  - `approveCustomer()` reuses the registration-time identity (backfilling only legacy records lacking one).
  - `login()` supports Mobile, `BK-CUS-XXXXXX`, and `loginId` case-insensitively with `escapeRegex()`.

## 3. Unified Parcel / Bag ID (`CUSTOMER_CODE-DDMMYY-DAILY_SERIAL`)
- **Format:** `buildUnifiedParcelId(customerCode, dateKey, dailySerial)` generates e.g. `CHETAN-271126-001`, `CHETAN-A1-271126-003`, `CHETAN-271126-1000` (IST `Asia/Kolkata`, year range 2000–2099 guarded).
- **Booking Storage & Exports:**
  - [`apps/api/src/modules/bookings/booking.model.ts`](../apps/api/src/modules/bookings/booking.model.ts): Added `bookingIdFormatVersion` (`LEGACY_BKF | UNIFIED_V1`) and `customerCode`.
  - [`apps/api/src/modules/bookings/booking.service.ts`](../apps/api/src/modules/bookings/booking.service.ts): `createCustomerBooking()` generates unified `bookingId` while preserving internal `dailySerial`/`dateKey` and legacy `BKF-*` / guest bookings; `exportCustomerBookingsExcel()` outputs `Parcel / Bag ID`.
  - [`apps/api/src/modules/bookings/excel.service.ts`](../apps/api/src/modules/bookings/excel.service.ts): Sanitizes spreadsheet formula prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`).
  - [`apps/api/src/modules/sheets/sheets.service.ts`](../apps/api/src/modules/sheets/sheets.service.ts): Appended `Customer Code` and `Login ID` columns (`A:T`) to `CUSTOMER_REGISTRATIONS_HEADERS`.

## 4. Legacy Customer Migration Tooling
- **Script:** [`apps/api/src/scripts/migrate-customer-identities.ts`](../apps/api/src/scripts/migrate-customer-identities.ts)
- Deterministic `{ createdAt: 1, _id: 1 }` ordering, `--dry-run`, `--batch-size=<n>`, `--mongo-uri=<uri>`, idempotent re-runs, and `DailyCounterModel` synchronization.

## 5. Frontend & Mobile 2x2 Registration Grid
- **Booking Success & Portal UI:**
  - [`apps/web/app/(customer)/customer/book/page.tsx`](../apps/web/app/(customer)/customer/book/page.tsx): Unified `PARCEL / BAG ID` card with Copy ID button, Date, Status, and action buttons.
  - [`apps/web/app/(customer)/layout.tsx`](../apps/web/app/(customer)/layout.tsx): Removed hardcoded `'chetan mali'` / `'BK-CUS-000002'` fallback.
  - Updated [`login/page.tsx`](../apps/web/app/(customer)/customer/login/page.tsx), [`dashboard/page.tsx`](../apps/web/app/(customer)/customer/dashboard/page.tsx), [`bookings/page.tsx`](../apps/web/app/(customer)/customer/bookings/page.tsx), [`shipment/[id]/page.tsx`](../apps/web/app/(customer)/customer/shipment/[id]/page.tsx), [`shipment/print-all/page.tsx`](../apps/web/app/(customer)/customer/shipment/print-all/page.tsx), [`admin/customers/page.tsx`](../apps/web/app/admin/customers/page.tsx), and [`admin/bookings/page.tsx`](../apps/web/app/admin/bookings/page.tsx).
- **Registration Form Mobile 2x2 Grid:**
  - [`apps/web/app/(customer)/customer/register/page.tsx`](../apps/web/app/(customer)/customer/register/page.tsx) & [`apps/web/components/forms/BusinessBrandingFields.tsx`](../apps/web/components/forms/BusinessBrandingFields.tsx): Paired fields (`Full Name` + `Mobile`, `Email` + `DOB`, `Business Name` + `Business Logo`, `Landmark` + `Apartment/Suite`, and `City` + `State` with `PIN Code` spanning below) in a 2-column grid on mobile (`grid-cols-2`), reducing mobile vertical scrolling while preserving desktop layout.
