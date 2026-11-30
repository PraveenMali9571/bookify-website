# 10 — Backend Modules & Functions

Full function index in [`functions.json`](./functions.json) (`FUNC-0001` through `FUNC-0033`).

## Module Summary (`apps/api/src/modules/`)
1. **`auth` (`auth.routes.ts`, `auth.controller.ts`, `auth.service.ts`):** Staff JWT login (`bcrypt.compare`), `DEFAULT_ROLE_PERMISSIONS`, `seedInitialAdminIfEmpty()` (`admin@bookify.in`), and non-production offline dev login fallback.
2. **`users` (`user.model.ts`):** Staff user schema with `comparePassword` method.
3. **`customers` (`customer.routes.ts`, `customer.controller.ts`, `customer.service.ts`, `customer.model.ts`):** Self-registration (`PENDING_APPROVAL`), admin list/detail/approve/reject/suspend, 24h SHA-256 single-use `setupToken`, `setupPassword`, `login` (mobile or `BK-CUS-XXXXXX`), `refreshToken` with `activeRefreshJtiHash` replay detection, `logout` (`tokenVersion++`), `updateAddress`. Uses `runWithOptionalTransaction()` for replica-set vs standalone MongoDB compatibility.
4. **`bookings` (`booking.routes.ts`, `booking.controller.ts`, `booking.service.ts`, `booking.model.ts`, `excel.service.ts`):** Guest `createBooking` and customer `createCustomerBooking` (idempotent, IST `dailySerial`, volumetric/chargeable weight), paginated queries, IDOR-isolated `getCustomerBookingById`, zero-dependency OpenXML `.xlsx` generator (`ExcelService.generateXlsxBuffer` with raw DEFLATE & CRC32).
5. **`counters` (`counter.model.ts`, `counter.service.ts`):** Atomic `findOneAndUpdate` `$inc` counters for `CUSTOMER_DAILY_REGISTER` (IST `YYYY-MM-DD`) and `GLOBAL_CUSTOMER_ID` (`BK-CUS-000001`), with 3-attempt retry on E11000 upsert race.
6. **`pricing` (`pricing.routes.ts`, `pricing.controller.ts`, `pricing.service.ts`, `pricing.calculator.ts`, `pricing.model.ts`):** Admin-only rate CRUD and quote calculation (`determineZoneFromPincode`, `computeShipmentPricing`, `calculateVolumetricWeight`).
7. **`leads` (`lead.routes.ts`, `lead.controller.ts`, `lead.model.ts`):** `LeadModel` and `WebsiteVisitorLeadModel`, with async Google Sheets sync for connect leads.
8. **`documents` (`document.routes.ts`, `document.controller.ts`, `document.model.ts`):** Public verified credentials + admin create/verify.
9. **`blogs` (`blog.routes.ts`, `blog.controller.ts`, `blog.model.ts`):** Bilingual EN/HI SEO blog posts + `seedSampleBlogsIfEmpty()`.
10. **`sheets` (`sheets.routes.ts`, `sheets.controller.ts`, `sheets.service.ts`):** Durable MongoDB outbox (`GoogleSheetSyncJobModel`), `UPSERT_CUSTOMER`, `APPEND_STATUS_HISTORY`, `APPEND`, per-key lock (`inFlightKeys`), and 30s retry worker.
11. **`notifications` (`notification.routes.ts`, `notification.model.ts`, `notification.service.ts`, `socket.server.ts`):** Idempotent `eventKey` persistence + Socket.IO `admin:notifications` room broadcast.
12. **`carriers` (`carrier.service.ts`, `carrier.types.ts`, `adapters/*`):** Pluggable adapter registry (`INDIA_POST`, `RAILWAY_PARCEL`, `PRIVATE_COURIER_NETWORK`). Not exposed via HTTP routes.
13. **`audit` (`audit.model.ts`):** `AuditLogModel` + `logAuditEvent()` helper.
