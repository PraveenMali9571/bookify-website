# 14 — End-to-End Workflows

Machine-readable workflows in [`workflows.json`](./workflows.json) (`FLOW-0001` through `FLOW-0005`).

## FLOW-0001: Customer Self-Registration & Admin Approval (`VERIFIED_TEST`)
1. Customer submits `/customer/register` -> `POST /api/v1/customers/register` (`CustomerRegistrationSchema`).
2. `CustomerService.register()` verifies DB connected (`503` if offline), checks duplicate `mobile`/`email`, saves `CustomerModel` (`PENDING_APPROVAL`), creates 2 `GoogleSheetSyncJob` outbox docs (`UPSERT_CUSTOMER`, `APPEND_STATUS_HISTORY`), creates `NEW_REGISTRATION` Admin notification + emits Socket.IO `admin:notification` & `admin:customer_updated`.
3. Admin clicks Approve in `/admin/customers` -> `PATCH /api/v1/customers/admin/:id/approve`.
4. `CustomerService.approveCustomer()` allocates `BK-CUS-XXXXXX`, stores SHA-256 hash of 32-byte random `setupToken` (24h expiry), sets `APPROVED`, logs `CUSTOMER_APPROVED`, queues Sheets sync, returns raw `setupToken` to Admin UI for WhatsApp dispatch.
5. Customer opens `/customer/setup-password?token=...` -> `GET /verify-token` -> `POST /setup-password` -> hashes password with `bcrypt`, clears token, increments `tokenVersion`.

## FLOW-0002: Customer Parcel Booking, Daily Register & Slip Print (`VERIFIED_TEST`)
1. Approved customer opens `/customer/book`; profile address is loaded via `GET /api/v1/customers/me`.
2. Customer can override sender address for this booking only or permanently update profile (`PATCH /api/v1/customers/address`).
3. Customer submits `POST /api/v1/customers/bookings` with `idempotencyKey`.
4. `BookingService.createCustomerBooking()` checks idempotency, computes volumetric & chargeable weight, atomically allocates IST `dailySerial` (`#001`, `#002`...), generates `BKF-YYYYMMDD-XXXXXX`, saves `BookingModel` (`PENDING_REVIEW`), notifies Admin via Socket.IO.
5. Customer views daily register at `/customer/bookings`, exports `.xlsx` via `GET /api/v1/customers/bookings/export/excel`, or prints single/batch slips at `/customer/shipment/[id]` and `/customer/shipment/print-all`.

## FLOW-0003: Admin Booking Status Update (`VERIFIED_SOURCE`)
- Admin submits `PATCH /api/v1/bookings/:id/status` -> updates `status`, `assignedCarrier`, `carrierTrackingNumber`, appends `statusHistory`, logs `UPDATE_BOOKING_STATUS`, queues `Bookings` Sheets sync.

## FLOW-0004: Customer Token Refresh & Replay Detection (`VERIFIED_TEST`)
- `apps/web/lib/api.ts` intercepts `401` on `/customers/*` and calls `POST /api/v1/customers/refresh` (with `activeRefreshJtiHash` verification). Reuse of an old refresh token increments `tokenVersion` and revokes the session.
