# 15 — State Machines & Lifecycle Behavior

State diagram in [`diagrams/10_state_machines.mmd`](./diagrams/10_state_machines.mmd).

## 1. Booking Status (`BookingStatus` — `packages/shared-types/src/index.ts`)
- **States:** `PENDING_REVIEW` (initial), `APPROVED`, `PROCESSING`, `DISPATCHED`, `IN_TRANSIT`, `OUT_FOR_DELIVERY`, `DELIVERED` (terminal), `REJECTED` (terminal), `CANCELLED` (terminal).
- **Enforcement (`VERIFIED_SOURCE`):** Transitions are NOT centrally constrained by a transition guard in `booking.service.ts` (`updateBookingStatus` accepts any valid `BookingStatus` string from `req.body` without validating prior state or Zod schema on `PATCH /:id/status`).

## 2. Customer Account Status (`CustomerAccountStatus`)
- **States:** `PENDING_APPROVAL` (initial), `APPROVED`, `REJECTED`, `SUSPENDED`.
- **Transitions (`customer.service.ts`):**
  - `PENDING_APPROVAL` -> `APPROVED` (`approveCustomer` blocks if already `APPROVED`).
  - Any -> `REJECTED` (`rejectCustomer` requires `reason`).
  - Any -> `SUSPENDED` (`suspendCustomer` requires `reason`, increments `tokenVersion`).

## 3. Google Sheet Sync Job Status (`SyncStatus`)
- **States:** `PENDING` (initial), `SUCCESS` (terminal), `FAILED` (retried up to `maxAttempts: 5` with exponential backoff `30s * 2^(attempt-1)`).
