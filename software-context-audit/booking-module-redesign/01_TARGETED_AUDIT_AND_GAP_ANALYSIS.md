# Bookify — Customer-Centric Admin Booking Module
## Phase 01: Targeted Context Audit, Reusability & Gap Analysis

> **Audit Date:** 2026-11-27  
> **Base Commit:** `f689c5b08b3e2b132cdc018e6580daae6c06f500` (`master`, dirty working tree preserved)  
> **Scope:** Redesign of the Admin Bookings module (`Admin Panel → Bookings Tab → Registered Customer Cards → Selected Customer → Month Calendar → Selected Date → Date-Wise Booking Details → Bulk & Individual Operations`) while preserving backward-compatible access to global/legacy bookings.  
> **Evidence Conventions:** `VERIFIED_SOURCE`, `VERIFIED_TEST`, `VERIFIED_RUNTIME`, `CONFIGURED`, `DOCUMENTED_ONLY`, `PARTIAL`, `DISCONNECTED`, `CONFLICTING`, `INFERRED`, `UNKNOWN`.

---

## 1. Skill Discovery & Activation

Inspection of the active development environment confirms the following available tools, subagents, and skills:

- **Available Skills:** `agy-customizations`, `antigravity-guide`, `automation`, `conversations`, `generative_ui`, `mcp-app-development`, `migrate-agent-settings`, `migrate-workflows`, `plugin`, `ponytail`, `ponytail-audit`, `ponytail-debt`, `ponytail-gain`, `ponytail-help`, `ponytail-review`, `run-workflow`, `swarm_monitor`, `swarm_pane`, `ui-plugin-navigation`.
- **Available Subagents:** `self`, `research`, `browser`, `image-generator`.
- **Capabilities Applied Directly:** No separate domain-specific engineering skill files (e.g., dedicated Next.js, Mongoose, or QA skills) are installed in the environment. Accordingly, source-grounded architecture, TypeScript contract analysis, Express/Mongoose schema & index review, Next.js App Router UI/UX component audit, Socket.IO real-time audit, security/RBAC review, and performance analysis were performed directly against the repository source and `software-context-audit/` index.

---

## 2. Target Business Flow & Legacy Booking Compatibility

### 2.1 Target Flow
```text
Admin Panel (/admin)
  └─ Bookings Tab (/admin/bookings)
       ├─ Mode A (Primary): Registered Customer Cards (paginated, searchable, live KPIs)
       │    └─ Selected Customer
       │         └─ Month Calendar (IST dateKey, Google Calendar-inspired grid)
       │              └─ Selected Date
       │                   └─ Date-Wise Booking Details
       │                        └─ Bulk & Individual Operations (status, pickup, payment, export, print, WhatsApp)
       └─ Mode B (Backward-Compatible): Walk-in / Unlinked & Global Bookings View
```

### 2.2 Legacy & Guest Bookings Handling (`VERIFIED_SOURCE`)
- **Current Behavior:** Public guest bookings submitted via `POST /api/v1/bookings` (`BookingService.createBooking` in `apps/api/src/modules/bookings/booking.service.ts`) generate `bookingId` in `BKF-YYYYMMDD-XXXXXX` format (`bookingIdFormatVersion: 'LEGACY_BKF'` default in `apps/api/src/modules/bookings/booking.model.ts`). They populate `customer: { name, mobile, email, customerType }`, `pickupAddress`, `receiverAddress`, and `parcel`, but have **no** `customerId`, `customerCustomId`, `customerCode`, `dailySerial`, or `dateKey`.
- **Global View:** `GET /api/v1/bookings` (`BookingController.getBookings`) currently returns all bookings (both `LEGACY_BKF` and `UNIFIED_V1`) sorted by `createdAt: -1`, paginated (`limit` capped at `50`).
- **Backward-Compatible Recommendation:**
  1. Keep `GET /api/v1/bookings` intact for global search/filtering and add an optional `unlinkedOnly=true` (`customerId: { $exists: false }`) or `customerId` filter.
  2. In `/admin/bookings`, provide a top-level segmented toggle or pinned summary card: **Registered Customers** (default) | **Walk-in / Unlinked (`BKF-*`)** | **All Bookings (Global)** so operations staff never lose access to guest or pre-portal bookings.

---

## 3. Domain Audits (Source-Verified Findings)

### 3.1 Customer Dashboard Audit (`VERIFIED_SOURCE`)
| Capability | Current State | Evidence & Source |
| :--- | :--- | :--- |
| Registered customer listing | Exists with `status`, `search`, `page`, `limit` (max 50) | `GET /api/v1/customers/admin` (`CustomerService.getCustomers`, `customer.service.ts:282-325`) |
| Customer search | Searches `fullName`, `mobile`, `customerId`, `customerCode`, `loginId`, `email` using `escapeRegex` | `customer.service.ts:298-308` |
| Customer identification | `customerId` (`BK-CUS-XXXXXX`), `customerCode` (`CHETAN`, `CHETAN-A1`), `loginId` (`CHETAN-000001`) | `customer.model.ts:30-34`, `identity.util.ts` |
| Registration status | `PENDING_APPROVAL`, `APPROVED`, `REJECTED`, `SUSPENDED` | `customer.model.ts:40-46` |
| Customer-booking link | `BookingModel.customerId` (`ObjectId` ref `Customer`), `customerCustomId`, `customerCode` | `booking.model.ts:70-72` |
| Today's booking count | Exists only for single customer portal (`getCustomerTodayBookings`), not aggregated on admin customer list | `booking.service.ts:485-498` |
| Latest booking activity | Missing on customer listing | Not in `CustomerService.getCustomers` |
| Pending pickup count | Missing (no pickup status field exists) | `booking.model.ts` |
| Outstanding payment info | Missing (only `shipmentBilling.paymentMode` & `codAmount` exist, no payment status/collected amount) | `booking.model.ts:40-50` |
| Total booking & parcel counts | Missing on customer listing (`shipmentBilling.boxesCount` exists per booking) | `booking.model.ts:46` |

**Database Aggregation Strategy:** Do **not** fetch all bookings for all customers into the frontend. First paginate `CustomerModel` (page size 12–24), extract the page's `_id` array, and run a single `BookingModel.aggregate([...])` with `$match: { customerId: { $in: pageCustomerIds } }` and `$group` by `$customerId` to compute `totalBookings`, `totalParcels` (`$sum: { $ifNull: ['$shipmentBilling.boxesCount', 1] }`), `todayBookings` (`$sum` where `dateKey === istToday`), `latestBookingAt` (`$max: '$createdAt'`), `pendingPickupCount`, and `pendingPaymentCount` / `outstandingAmountInr`.

### 3.2 Calendar Audit (`VERIFIED_SOURCE`)
- **Existing Support:**
  - IST date key utility: `CounterService.getIstDateKey(date)` (`apps/api/src/modules/counters/counter.service.ts:11-18`) formats `YYYY-MM-DD` in `Asia/Kolkata` via `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' })`.
  - Per-customer single-day query: `BookingService.getCustomerTodayBookings(customerId, dateKey)` (`booking.service.ts:485-498`) queries `{ customerId, dateKey }` sorted by `dailySerial: 1`.
- **Gaps:**
  - No admin date-range or month-level summary endpoint exists.
  - No month-level aggregation returning per-day `bookingCount`, `parcelCount`, `pendingPickupCount`, `completedPickupCount`, `pendingPaymentCount`, `completedPaymentCount`, `totalAmountInr`, `pendingAmountInr`.
  - No calendar UI component or calendar npm dependency (`react-day-picker`, `fullcalendar`, `date-fns`, `dayjs`) exists in `apps/web/package.json`.
- **Recommendation:** Build a zero-dependency, lightweight Google Calendar-inspired month grid component (`AdminBookingMonthCalendar`) using native `Date` + `Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' })` and existing `ClayCard`/`ClayBadge`/`lucide-react` primitives in Bookify's Maroon/Gold/Cream theme.

### 3.3 Date-Wise Booking Details Attribute Classification (`VERIFIED_SOURCE`)

| Attribute Group | Field(s) | Classification | Notes |
| :--- | :--- | :--- | :--- |
| Booking Reference | `bookingId`, `bookingIdFormatVersion`, `dailySerial` | **Existing and usable** | `UNIFIED_V1` (`CODE-DDMMYY-SERIAL`) & `LEGACY_BKF` (`BKF-YYYYMMDD-XXXXXX`) |
| Customer Reference | `customerId`, `customerCustomId`, `customerCode` | **Existing and usable** | Populated on `createCustomerBooking`; absent on guest `createBooking` |
| Booking Timestamp | `createdAt`, `updatedAt`, `dateKey` | **Existing and usable** | `dateKey` is IST `YYYY-MM-DD`; absent on guest `createBooking` |
| Sender Details | `pickupAddress.*`, `customer.{name,mobile,email,customerType}` | **Existing and usable** | Complete address + contact fields |
| Receiver Details | `receiverAddress.*` | **Existing and requires enhancement** | `createCustomerBooking` writes `recipient.deliveryInstructions` into `receiverAddress.preferredTimeSlot` (`booking.service.ts:353`) |
| Parcel Details & Qty | `parcel.{parcelType,contentsDescription,declaredValueInr}`, `shipmentBilling.boxesCount` | **Existing and usable** | `boxesCount` defaults to `1` |
| Weight & Dimensions | `parcel.{actualWeightKg,lengthCm,widthCm,heightCm,volumetricWeightKg,chargeableWeightKg}` | **Existing and usable** | Computed server-side via `calculateVolumetricWeight` |
| Service Type | `parcel.parcelType` (`DOCUMENT`\|`PACKAGE`), `assignedCarrier` | **Existing but requires enhancement** | No dedicated `serviceType` enum (e.g., Speed Post, Registered Parcel, Express) |
| Booking Status | `status`, `statusHistory[]` | **Existing and requires enhancement** | 9 states; `PATCH /:id/status` lacks Zod validation (`SEC-0005`) and transition guard |
| Carrier & AWB | `assignedCarrier`, `carrierTrackingNumber` | **Existing and usable** | Updated via `PATCH /api/v1/bookings/:id/status` |
| Booking Amount | `estimatedPriceInr`, `finalPriceInr` | **Existing but disconnected** | Defined in `BookingSchema` (`booking.model.ts:119-120`) but never populated or editable |
| Billing / COD | `shipmentBilling.{paymentMode,codAmount,invoiceNumber,ewayBillNumber,declaredValue}` | **Existing and requires enhancement** | Captures billing intent (`PREPAID`/`COD`), not payment collection status |
| Payment Collection | `payment.{status,amountInr,completedAt,reference,mode,recordedBy}` | **Missing** | Required for pending/completed payment tracking & audit trail |
| Pickup Execution | `pickup.{status,completedAt,recordedBy,notes}` | **Missing** | `pickupAddress.preferredPickupDate` / `preferredTimeSlot` exist on schema but are not operational pickup tracking |
| Receipt Generation | Single & batch printable HTML slips | **Existing and usable** | `window.print()` only; no downloadable PDF |
| Additional Metadata | `handlingInstructions[]`, `customFields[]`, `internalNotes` | **Existing and requires enhancement** | `customFields` works per-booking but lacks admin field definitions & export mapping |

### 3.4 Export & Communication Audit (`VERIFIED_SOURCE`)
- **Single Consignment Slip:** `apps/web/app/(customer)/customer/shipment/[id]/page.tsx` — Printable HTML slip using `window.print()`. Can be extracted into a shared `ConsignmentSlipView` component for both Customer and Admin portals.
- **Batch Consignment Slip:** `apps/web/app/(customer)/customer/shipment/print-all/page.tsx` — Renders multiple slips separated by CSS `pageBreakAfter: 'always'` and calls `window.print()`.
- **Downloadable PDF Generation:** **Missing (`UNKNOWN` / Absent).** No PDF library (`jspdf`, `pdfkit`, `puppeteer`, `playwright`) is installed in `apps/api` or `apps/web`. Browser `window.print()` ("Save as PDF") is a browser print dialog, **not** programmatic downloadable PDF generation.
- **XLSX Generation:** `ExcelService.generateXlsxBuffer` (`apps/api/src/modules/bookings/excel.service.ts`) — Pure Node.js zero-dependency OpenXML `.xlsx` generator with `sanitizeSpreadsheetText()` formula-injection protection (`=`, `+`, `-`, `@`, `\t`, `\r`). Currently only exposed to customers (`GET /api/v1/customers/bookings/export/excel`). Directly reusable for Admin customer/date/bulk exports.
- **Google Sheets Integration:** `SheetsService` (`apps/api/src/modules/sheets/sheets.service.ts`) — Durable MongoDB outbox (`GoogleSheetSyncJobModel`) with 30s retry worker.
- **WhatsApp Utilities:**
  - `whatsappLink(number, message)` (`apps/web/lib/shipping.ts:31-33`) — Client-side `https://wa.me/91...` **click-to-chat** launcher. Used in `shipment/[id]/page.tsx` and `admin/customers/page.tsx`.
  - `POST /api/send-whatsapp` (`apps/web/app/api/send-whatsapp/route.ts`) — Calls Meta WhatsApp Cloud API (`graph.facebook.com/v21.0`) only when `WHATSAPP_CLOUD_API_TOKEN` & `WHATSAPP_PHONE_NUMBER_ID` env vars are configured (otherwise returns `mocked`), and is hardcoded to the Udaipur desk number (`919571612594`) for public shipment inquiries. **Automated WhatsApp message or PDF/slip delivery to customers/recipients does NOT exist.**

### 3.5 Pickup & Payment Audit (`VERIFIED_SOURCE`)
- **Current State:** Neither pickup nor payment has an independent state machine. Only `BookingModel.status` (`BookingStatus`) exists.
- **`PAYMENT_RECEIVED` Disconnection (`DISCONNECTED`):** `NotificationType` in `packages/shared-types/src/index.ts:393` and `notification.model.ts:18` defines `'PAYMENT_RECEIVED'`, but no controller, service, or route triggers it.
- **Recommended Domain Model (Orthogonal Subdocuments on `BookingModel`):**
  - Keep `BookingStatus` for parcel logistics lifecycle (`PENDING_REVIEW` → `APPROVED` → `PROCESSING` → `DISPATCHED` → `IN_TRANSIT` → `OUT_FOR_DELIVERY` → `DELIVERED` / `REJECTED` / `CANCELLED`).
  - Add `pickup: { status: 'PENDING' | 'COMPLETED', completedAt?: Date, recordedBy?: string, notes?: string }` (default `status: 'PENDING'`).
  - Add `payment: { status: 'PENDING' | 'COMPLETED', amountInr?: number, completedAt?: Date, reference?: string, mode?: 'CASH' | 'UPI' | 'BANK_TRANSFER' | 'COD' | 'PREPAID', recordedBy?: string, notes?: string }` (default `status: 'PENDING'`).
  - **Authorized Corrections & Audit Trail:** Allow `SUPER_ADMIN` (and optionally `OPERATIONS` with mandatory `correctionReason`) to revert or adjust `pickup` / `payment` fields, recording every change and correction in `AuditLogModel` via `logAuditEvent()` (`apps/api/src/modules/audit/audit.model.ts`).

### 3.6 Dynamic Custom Fields Audit (`VERIFIED_SOURCE`)
- **Existing Support:**
  - `BookingModel.customFields`: array of `{ key, label, fieldType: 'TEXT' | 'NUMBER' | 'DATE', value }`.
  - `CustomFieldSchema` (`packages/validation/src/index.ts:191-204`): enforces `key` regex `/^[a-zA-Z0-9_-]+$/`, blocks reserved keys (`id`, `_id`, `status`, `bookingid`, `customerid`, `dailyserial`, `datekey`, `createdat`, `updatedat`), `value.length <= 20`, max 20 fields, unique keys.
  - UI: `SectionCustomFields.tsx` (`apps/web/components/forms/SectionCustomFields.tsx`) allows ad-hoc per-section custom fields in `/customer/book`.
- **Missing:**
  - No `CustomFieldDefinitionModel` for admin-configured fields (global or customer-scoped) with `key`, `label`, `fieldType`, `required`, `sortOrder`, `isActive`, `showInExport`, `maxLength`.
  - No export column mapping (currently `BookingService.exportCustomerBookingsExcel` concatenates all `customFields` into a single `'Custom Fields'` cell: `f.label: f.value | ...`).
- **Recommendation:** Introduce a `CustomFieldDefinitionModel` (`customfielddefinitions` collection) managed by Admins, while keeping `BookingModel.customFields[]` as the immutable per-booking value snapshot (preserving historical compatibility even if an admin renames or deactivates a definition later). Reject any unvalidated arbitrary keys via Zod validation against active definitions + `CustomFieldSchema`.

### 3.7 Real-Time Architecture Audit (`VERIFIED_SOURCE`)
- **Server:** `apps/api/src/modules/notifications/socket.server.ts` initializes a single `SocketIOServer` attached to the HTTP server.
- **Auth & Rooms:** `io.use()` verifies `ENV.JWT_SECRET`, explicitly rejects `type === 'CUSTOMER_AUTH'`, requires role in `['SUPER_ADMIN', 'OPERATIONS', 'PRICING_OFFICER', 'CONTENT_EDITOR']`, and joins `ADMIN_NOTIFICATIONS_ROOM` (`'admin:notifications'`).
- **Existing Events:** `notification:connected`, `admin:notification`, `admin:customer_updated`.
- **Frontend:** `AdminNotificationCenter.tsx` (`apps/web/components/admin/AdminNotificationCenter.tsx`) maintains one Socket.IO connection per admin session (with `reconnection: true`, `2000ms`–`15000ms` backoff) and bridges events to pages via `window.dispatchEvent(new CustomEvent(...))`.
- **Extension Plan:** Do **not** create a second WebSocket server. Add `emitAdminBookingUpdate(payload)` in `socket.server.ts` emitting `'admin:booking_updated'` to `ADMIN_NOTIFICATIONS_ROOM` on booking creation, status change, pickup update, payment update, and bulk operations. Bridge via `CustomEvent('bookify:admin-booking-updated')` in `AdminNotificationCenter.tsx` so `/admin/bookings` patches state or refreshes only the affected customer/date slice.

### 3.8 Performance & Security Audit (`VERIFIED_SOURCE`)
- **Performance Bottlenecks Identified:**
  1. Missing compound indexes on `bookings` for customer-calendar and pending-state aggregations: `{ customerId: 1, dateKey: 1, status: 1 }`, `{ customerId: 1, 'pickup.status': 1 }`, `{ customerId: 1, 'payment.status': 1 }`, `{ bookingIdFormatVersion: 1, createdAt: -1 }`.
  2. `AdminBookingsPage` currently fetches all bookings into a single flat table without customer/date scoping.
  3. `ExcelService.generateXlsxBuffer` uses `zlib.deflateRawSync` — fast for daily registers (< 1,000 rows), but bulk exports should enforce a sane row cap (e.g., 2,000 rows) to avoid blocking the Node.js event loop.
  4. Avoid Redis/queues/microservices: MongoDB compound indexes + paginated `$match`/`$group` aggregation + targeted Socket.IO invalidation meet operational requirements cleanly.
- **Security Findings Verified:**
  1. `PATCH /api/v1/bookings/:id/status` (`booking.routes.ts:36-41`) has **no** `validateRequest` Zod middleware (`SEC-0005`). All new and updated admin booking/pickup/payment/bulk endpoints MUST use `validateRequest(...)`.
  2. Admin routes use `authenticateJwt` + `requirePermission('bookings.view' | 'bookings.manage')` or `requireRole(['SUPER_ADMIN', 'OPERATIONS'])`. Never rely on hidden UI buttons for access control.
  3. Export endpoints for Admin MUST require `authenticateJwt` + `requirePermission('bookings.view')` (not `CUSTOMER_JWT`), and continue using `ExcelService.sanitizeSpreadsheetText()` to prevent CSV/XLSX formula injection.
  4. Customer-level data isolation: Admin queries scoped by `customerId` must validate `mongoose.Types.ObjectId.isValid(customerId)` and never leak across customers in calendar/export responses.
  5. Auditability: Every status, pickup, payment, and bulk mutation (especially payment/pickup corrections) must call `logAuditEvent()`.

---

## 4. Mandatory Deliverables

### A. Existing Capability Inventory

| Feature | Current Status | Existing Source File | Existing Function / Component / API | Evidence Classification | Reusability | Required Modification |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| Admin customer list & search | Implemented | `apps/api/src/modules/customers/customer.service.ts` | `CustomerService.getCustomers`, `GET /api/v1/customers/admin` | `VERIFIED_SOURCE` | Extend | Add booking KPIs aggregation endpoint (`bookings/admin/customers`) |
| Customer booking creation & IST `dateKey` | Implemented | `apps/api/src/modules/bookings/booking.service.ts` | `BookingService.createCustomerBooking`, `CounterService.getIstDateKey` | `VERIFIED_SOURCE` | Reuse directly | Initialize default `pickup.status='PENDING'`, `payment.status='PENDING'` |
| Global admin booking list | Implemented | `apps/api/src/modules/bookings/booking.service.ts` | `BookingService.getBookings`, `GET /api/v1/bookings` | `VERIFIED_SOURCE` | Extend | Add `customerId`, `dateKey`, `unlinkedOnly` filters |
| Booking status update | Partial (no Zod) | `apps/api/src/modules/bookings/booking.routes.ts` | `PATCH /api/v1/bookings/:id/status` | `VERIFIED_SOURCE` | Extend | Add Zod validation (`SEC-0005`), transition validation, socket emit |
| Pickup tracking | Missing | `apps/api/src/modules/bookings/booking.model.ts` | `pickupAddress.preferredPickupDate` only | `PARTIAL` | Extend model | Add `pickup` subdocument + admin pickup & bulk pickup endpoints |
| Payment tracking | Missing | `apps/api/src/modules/bookings/booking.model.ts` | `shipmentBilling` (`paymentMode`, `codAmount`) only | `PARTIAL` | Extend model | Add `payment` subdocument + admin payment & correction endpoints |
| Month calendar summary | Missing | — | `getIstDateKey()` only | `PARTIAL` | Create new | Add month summary aggregation API & lightweight `AdminBookingMonthCalendar` UI |
| Daily register XLSX export | Implemented (Customer) | `apps/api/src/modules/bookings/excel.service.ts` | `ExcelService.generateXlsxBuffer`, `GET /customers/bookings/export/excel` | `VERIFIED_SOURCE` | Reuse & Extend | Expose admin export endpoint with dynamic custom field columns |
| Single & batch printable slips | Implemented (Customer) | `apps/web/app/(customer)/customer/shipment/[id]/page.tsx` | `CustomerShipmentSlipPage`, `PrintAllSlipsContent` | `VERIFIED_SOURCE` | Extract shared | Extract `ConsignmentSlipView` for Admin & Customer reuse |
| Downloadable PDF receipt | Missing | — | Browser `window.print()` only | `UNKNOWN` | Create new (if required) | Add lightweight PDF generator or server-side PDF if true `.pdf` download is required |
| WhatsApp click-to-chat | Implemented | `apps/web/lib/shipping.ts` | `whatsappLink(number, message)` | `VERIFIED_SOURCE` | Reuse directly | Reuse for Admin slip/status click-to-chat; do not claim automated delivery |
| Custom fields (per-booking) | Implemented | `packages/validation/src/index.ts`, `SectionCustomFields.tsx` | `CustomFieldSchema`, `SectionCustomFieldsList` | `VERIFIED_SOURCE` | Extend | Add `CustomFieldDefinitionModel` + admin config CRUD + export mapping |
| Real-time Admin Socket.IO | Implemented | `apps/api/src/modules/notifications/socket.server.ts` | `initSocketServer`, `AdminNotificationCenter.tsx` | `VERIFIED_SOURCE` | Extend | Add `admin:booking_updated` event & `bookify:admin-booking-updated` bridge |
| Audit logging | Implemented | `apps/api/src/modules/audit/audit.model.ts` | `AuditLogModel`, `logAuditEvent()` | `VERIFIED_SOURCE` | Reuse directly | Call on all pickup, payment, correction, and bulk actions |

---

### B. API Reusability Matrix

| Required Operation | Method | Existing Endpoint | Controller / Service | Request / Response Contract | Strategy |
| :--- | :--- | :--- | :--- | :--- | :--- |
| List global / unlinked bookings | `GET` | `/api/v1/bookings` | `BookingController.getBookings` | Query: `status, search, page, limit` → `{ items, total, page, totalPages }` | **Extend existing** (add `customerId`, `dateKey`, `unlinkedOnly`) |
| Get single booking details | `GET` | `/api/v1/bookings/:id` | `BookingController.getBookingById` | Param: `bookingId` → `BookingDocument` | **Reuse directly** |
| Update single booking status | `PATCH` | `/api/v1/bookings/:id/status` | `BookingController.updateBookingStatus` | Body: `{ status, notes, assignedCarrier, carrierTrackingNumber, finalPriceInr }` | **Extend existing** (add Zod schema + socket emit) |
| List customers with booking KPIs | `GET` | `/api/v1/customers/admin` (no KPIs) | `CustomerController.adminGetCustomers` | Query: `status, search, page, limit` → `{ items, total, page, totalPages }` | **Create new** `GET /api/v1/bookings/admin/customers` (paginated customers + `$group` booking KPIs) |
| Get customer month calendar summary | `GET` | — | `BookingController` / `BookingService` | Query: `month=YYYY-MM` → `{ month, days: [{ dateKey, bookingCount, parcelCount, pendingPickupCount, pendingPaymentCount, totalAmountInr, pendingAmountInr }] }` | **Create new** `GET /api/v1/bookings/admin/customers/:customerId/calendar` |
| Get customer date-wise bookings | `GET` | — (`customerGetTodayBookings` is customer-only) | `BookingController` / `BookingService` | Query: `date=YYYY-MM-DD, status?, pickupStatus?, paymentStatus?, page?, limit?` | **Create new** `GET /api/v1/bookings/admin/customers/:customerId/by-date` |
| Update pickup status / details | `PATCH` | — | `BookingController` / `BookingService` | Body: `{ pickupStatus, completedAt?, notes?, correctionReason? }` | **Create new** `PATCH /api/v1/bookings/:id/pickup` |
| Update payment status / details | `PATCH` | — | `BookingController` / `BookingService` | Body: `{ paymentStatus, amountInr?, reference?, mode?, completedAt?, notes?, correctionReason? }` | **Create new** `PATCH /api/v1/bookings/:id/payment` |
| Bulk booking operations | `PATCH` | — | `BookingController` / `BookingService` | Body: `{ bookingIds: string[], action: 'STATUS'\|'PICKUP'\|'PAYMENT', payload: {...} }` | **Create new** `PATCH /api/v1/bookings/admin/bulk` |
| Admin XLSX register export | `GET` | `/api/v1/customers/bookings/export/excel` (customer-only) | `BookingController` / `ExcelService` | Query: `customerId?, date?, fromDate?, toDate?` → `.xlsx` binary stream | **Create new** `GET /api/v1/bookings/admin/export/excel` (reuses `ExcelService`) |
| Admin custom field definitions CRUD | `GET/POST/PATCH` | — | New `CustomFieldController` | CRUD for `CustomFieldDefinition` (`key, label, fieldType, required, sortOrder, isActive, showInExport`) | **Create new** `/api/v1/bookings/admin/custom-fields` |

---

### C. Component Reusability Matrix

| Required Component | Existing Component | Actual File Path | Current Usage | Reuse Strategy | Required Modification |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Customer card grid & stats | `ClayCard`, `ClayBadge`, `ClayStatCard` | `apps/web/components/ui/ClayCard.tsx`, `ClayBadge.tsx`, `ClayStatCard.tsx` | Admin & Customer dashboards | **Reuse directly** | Compose into `CustomerBookingCardsGrid` |
| Search & filter controls | `ClayInput`, `ClaySelect`, `ClayButton` | `apps/web/components/ui/ClayInput.tsx`, `ClaySelect.tsx`, `ClayButton.tsx` | Admin pages | **Reuse directly** | None |
| Date-wise booking table | `ClayTable` | `apps/web/components/ui/ClayTable.tsx` | `/admin/bookings`, `/customer/bookings` | **Reuse directly** | Add checkbox selection column for bulk actions |
| Action & correction modals | `ClayModal` | `apps/web/components/ui/ClayModal.tsx` | `/admin/bookings`, `/admin/customers` | **Reuse directly** | Compose pickup, payment, and bulk action modals |
| Month calendar grid | None | — | — | **Create new** | Build lightweight `AdminBookingMonthCalendar` using native `Intl` IST + Clay UI |
| Printable consignment slip | Inline JSX in page | `apps/web/app/(customer)/customer/shipment/[id]/page.tsx` & `print-all/page.tsx` | Customer single & batch slip printing | **Extract shared** | Extract `ConsignmentSlipView` (`apps/web/components/bookings/ConsignmentSlipView.tsx`) |
| Dynamic custom field inputs | `SectionCustomFieldsList` | `apps/web/components/forms/SectionCustomFields.tsx` | `/customer/book` | **Extend** | Add `DynamicCustomFieldsRenderer` for admin-defined fields |
| Real-time socket listener | `AdminNotificationCenter` | `apps/web/components/admin/AdminNotificationCenter.tsx` | `AdminLayout` | **Extend** | Listen for `admin:booking_updated` and dispatch `bookify:admin-booking-updated` |
| WhatsApp click-to-chat | `whatsappLink` | `apps/web/lib/shipping.ts` | Customer slip & Admin customers | **Reuse directly** | Use for customer/recipient slip & payment reminders |

---

### D. Database Gap Analysis

#### 1. Existing Schemas & Relationships (`VERIFIED_SOURCE`)
- `CustomerModel` (`customers`): `_id`, `customerId` (`BK-CUS-XXXXXX`), `customerCode`, `loginId`, `fullName`, `mobile`, `email`, `registeredAddress`, `status`.
- `BookingModel` (`bookings`): `_id`, `bookingId`, `bookingIdFormatVersion`, `customerId` (ref `Customer`), `customerCustomId`, `customerCode`, `dailySerial`, `dateKey`, `idempotencyKey`, `customer`, `pickupAddress`, `receiverAddress`, `parcel`, `shipmentBilling`, `handlingInstructions`, `customFields`, `status`, `statusHistory`, `assignedCarrier`, `carrierTrackingNumber`, `estimatedPriceInr`, `finalPriceInr`, `syncedToGoogleSheets`, `createdAt`, `updatedAt`.
- `AuditLogModel` (`auditlogs`): `action`, `performedBy`, `userEmail`, `targetEntity`, `targetId`, `changes`, `ipAddress`, `timestamp`.

#### 2. Missing Attributes
- On `BookingModel`:
  - `pickup`: `{ status: 'PENDING' | 'COMPLETED', completedAt?: Date, recordedBy?: string, notes?: string }`
  - `payment`: `{ status: 'PENDING' | 'COMPLETED', amountInr?: number, completedAt?: Date, reference?: string, mode?: 'CASH' | 'UPI' | 'BANK_TRANSFER' | 'COD' | 'PREPAID', recordedBy?: string, notes?: string }`
  - `serviceType`: optional string/enum if distinct from `parcelType` and `assignedCarrier`.
- New Collection `CustomFieldDefinitionModel` (`customfielddefinitions`):
  - `key` (unique, lowercase alphanumeric + `_-`), `label`, `fieldType` (`'TEXT' | 'NUMBER' | 'DATE'`), `required` (boolean), `sortOrder` (number), `isActive` (boolean), `showInExport` (boolean), `exportHeader` (string), `createdBy`, `timestamps`.

#### 3. Indexes (Existing vs Recommended)
- **Existing on `bookings`:** `bookingId` (unique), `createdAt: -1`, `{ customerId: 1, dateKey: 1, dailySerial: 1 }` (partial unique), `{ customerId: 1, createdAt: -1 }`, `{ customerId: 1, idempotencyKey: 1 }` (partial unique), `status`, `dateKey`.
- **Recommended on `bookings`:**
  - `{ customerId: 1, dateKey: 1, status: 1 }` (covers customer calendar aggregation & date-wise filtering)
  - `{ customerId: 1, 'pickup.status': 1 }` (covers pending pickup KPIs)
  - `{ customerId: 1, 'payment.status': 1 }` (covers pending payment KPIs)
  - `{ dateKey: 1, createdAt: -1 }` (covers global daily views)
- **Recommended on `customfielddefinitions`:** `{ key: 1 }` (unique), `{ isActive: 1, sortOrder: 1 }`.

#### 4. Migration & Backward Compatibility
- All new `BookingModel` fields (`pickup`, `payment`) must be optional in TypeScript/Mongoose with safe defaults (`status: 'PENDING'`) and read-time fallbacks (`booking.pickup?.status || 'PENDING'`, `booking.payment?.status || 'PENDING'`) so zero downtime or destructive migration is required for existing records.
- Legacy `BKF-*` bookings without `customerId` or `dateKey` remain accessible via `GET /api/v1/bookings?unlinkedOnly=true` and can optionally derive IST `dateKey` from `createdAt` in read/export projections.

---

### E. Proposed File Change Manifest

- **Shared Packages (Contracts & Validation):**
  - `packages/shared-types/src/index.ts` — Add `PickupStatus`, `PaymentStatus`, `IBookingPickup`, `IBookingPayment`, `ICustomFieldDefinition`, `IAdminCustomerBookingSummary`, `ICalendarDaySummary`; extend `IBooking`.
  - `packages/validation/src/index.ts` — Add `AdminUpdateBookingStatusSchema`, `AdminUpdatePickupSchema`, `AdminUpdatePaymentSchema`, `AdminBulkBookingUpdateSchema`, `CustomFieldDefinitionSchema`.
- **Backend (`apps/api/src/`):**
  - `modules/bookings/booking.model.ts` — Add `pickup`, `payment` subdocuments & compound indexes.
  - `modules/bookings/customField.model.ts` *(new)* — `CustomFieldDefinitionModel`.
  - `modules/bookings/booking.service.ts` — Add customer KPI aggregation, month calendar aggregation, date-wise query, pickup/payment updates with `AuditLogModel`, bulk updates, and admin XLSX export.
  - `modules/bookings/booking.controller.ts` & `booking.routes.ts` — Expose new admin endpoints with `authenticateJwt`, `requirePermission`, and `validateRequest`.
  - `modules/notifications/socket.server.ts` — Add `emitAdminBookingUpdate()`.
- **Frontend (`apps/web/`):**
  - `lib/api.ts` — Add typed admin customer-booking, calendar, pickup, payment, bulk, export, and custom-field API functions.
  - `components/admin/AdminNotificationCenter.tsx` — Bridge `admin:booking_updated` to `bookify:admin-booking-updated`.
  - `components/bookings/ConsignmentSlipView.tsx` *(new shared)* — Extracted from customer slip pages for reuse in both portals.
  - `components/admin/bookings/CustomerCardsView.tsx`, `AdminBookingMonthCalendar.tsx`, `DateWiseBookingsPanel.tsx`, `BookingBulkActionBar.tsx`, `PickupPaymentModals.tsx` *(new)* — Modular UI components using `Clay*` primitives.
  - `app/admin/bookings/page.tsx` — Orchestrate the customer-centric drill-down flow + backward-compatible Global/Unlinked toggle.
  - `app/(customer)/customer/shipment/[id]/page.tsx` & `print-all/page.tsx` — Refactor to use shared `ConsignmentSlipView`.
- **Tests:**
  - `apps/api/tests/admin-bookings-redesign.test.ts` *(new)* — Unit/integration tests for aggregations, pickup/payment audit logs, RBAC, Zod validation, and backward compatibility with `LEGACY_BKF`.
- **Files That Must Remain Untouched:**
  - `apps/api/src/middleware/customerAuth.middleware.ts`, `apps/api/src/middleware/auth.middleware.ts`, `apps/api/src/modules/carriers/adapters/*`, `apps/web/app/(public)/*`.

---

### F. Implementation Roadmap (Dependency-Ordered Phases)

1. **Phase 1: Contracts, Schema & Indexes (`shared-types`, `validation`, `BookingModel`, `CustomFieldDefinitionModel`)**
   - *Acceptance Criteria:* TypeScript builds cleanly across all workspaces; existing `BookingModel` records deserialize with safe `PENDING` fallbacks; new Zod schemas reject invalid payloads.
2. **Phase 2: Backend Aggregations, Mutations & Security (`booking.service.ts`, `booking.controller.ts`, `booking.routes.ts`, `socket.server.ts`)**
   - *Acceptance Criteria:* Paginated customer KPIs, month calendar summary, date-wise listing, pickup/payment updates, bulk operations, and admin XLSX export pass RBAC (`bookings.view`/`bookings.manage`), Zod validation, and `logAuditEvent()` checks; `admin:booking_updated` emits to `admin:notifications`.
3. **Phase 3: Shared Slip Extraction & Admin Frontend (`ConsignmentSlipView`, `AdminBookingMonthCalendar`, `/admin/bookings`)**
   - *Acceptance Criteria:* Full drill-down flow works end-to-end; Global/Unlinked `BKF-*` toggle preserves legacy access; single/batch print and XLSX export work; Socket.IO updates refresh active views without full-page reload.
4. **Phase 4: Dynamic Custom Fields Management & Automated Verification**
   - *Acceptance Criteria:* Admin custom field definitions CRUD works, values validate against active definitions, XLSX exports include enabled custom field columns, and `tsx --test` suite passes.

---

### G. Performance Strategy

- **Query Architecture:** Paginate `CustomerModel` first (12–24 cards/page), then run a single `$match` + `$group` aggregation on `BookingModel` for only those customer IDs. Month calendar queries filter strictly by `{ customerId, dateKey: { $gte, $lte } }` using the `{ customerId: 1, dateKey: 1, status: 1 }` compound index.
- **Caching & Invalidation:** Avoid introducing Redis. Use React state keyed by `(customerId, month)` and `(customerId, dateKey)` with selective invalidation on `bookify:admin-booking-updated` Socket.IO events or local mutation responses.
- **Export Limits:** Enforce a 2,000-row synchronous cap on `ExcelService.generateXlsxBuffer` per request.
- **Measurable Targets:** Customer cards API `< 150ms` p95; Month calendar API `< 100ms` p95; Date-wise booking list `< 100ms` p95; Zero full-collection scans on `bookings`.

---

### H. Risk & Assumption Register

| ID | Category | Risk / Assumption | Mitigation |
| :--- | :--- | :--- | :--- |
| `RISK-01` | Business Rule | Whether `OPERATIONS` role may perform post-completion payment/pickup corrections or only `SUPER_ADMIN`. | Enforce `bookings.manage` for initial marking and require `SUPER_ADMIN` (or explicit `correctionReason` + `AuditLog`) for reverting completed payment/pickup states. |
| `RISK-02` | Data Migration | Legacy `BKF-*` bookings lack `dateKey` and `customerId`. | Keep `Global / Unlinked` view in `/admin/bookings`; derive IST `dateKey` from `createdAt` in read projections if needed. |
| `RISK-03` | PDF Requirement | No server/client PDF library exists (`window.print()` only). | Confirm with stakeholder if browser Print-to-PDF suffices; otherwise add `pdfkit` in Phase 3/4. |
| `RISK-04` | WhatsApp Delivery | Automated WhatsApp document/message delivery to arbitrary recipients is not implemented (`whatsappLink` is click-to-chat; `/api/send-whatsapp` targets desk only). | Use `whatsappLink` click-to-chat for Phase 2–3; treat automated Cloud API customer notifications as a separate opt-in integration. |
| `RISK-05` | Security (`SEC-0002`) | Admin JWT is stored in `localStorage` (`bookify_admin_token`). | Ensure all new admin UI inputs/custom fields are React-escaped (no `dangerouslySetInnerHTML`) to prevent XSS token exfiltration. |
