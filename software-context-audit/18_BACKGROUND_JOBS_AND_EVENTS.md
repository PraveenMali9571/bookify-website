# 18 — Background Jobs, Queues & Real-Time Events

Machine-readable inventory in [`jobs-and-events.json`](./jobs-and-events.json) (`JOB-0001` through `JOB-0004`).

## 1. Google Sheets Outbox Worker (`JOB-0001`)
- **Producer:** `BookingService`, `LeadController`, `CustomerService` via `sheetsService.createSyncJobDocument()` / `queueSyncJob()`.
- **Store:** `GoogleSheetSyncJobModel` (`PENDING`, `SUCCESS`, `FAILED`).
- **Worker:** `sheetsService.startSyncWorker(30_000)` started in `server.ts` (when MongoDB connected), stopped on `SIGTERM`/`SIGINT`.
- **Concurrency & Retry:** Per-key promise lock (`targetTab:entityId`), max 5 attempts, exponential backoff `30_000 * 2^(attemptCount - 1)` ms.

## 2. Socket.IO Real-Time Events (`socket.server.ts`)
- **Auth Middleware:** Verifies `ENV.JWT_SECRET`, rejects `CUSTOMER_AUTH`, requires one of 4 staff roles, joins room `admin:notifications`.
- **Events Emitted:**
  - `notification:connected` (on connect)
  - `admin:notification` (on `NotificationService.createNotification` for `ADMIN` after MongoDB persistence)
  - `admin:customer_updated` (on customer register, approve, reject)
