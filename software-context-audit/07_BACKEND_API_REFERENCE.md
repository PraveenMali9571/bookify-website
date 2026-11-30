# 07 — Backend API Reference

Total registered endpoints: **47** (46 Express endpoints in `@bookify/api` + 1 Next.js App Router API endpoint in `@bookify/web`). Full machine-readable specs in [`endpoints.json`](./endpoints.json).

## 1. Core & Auth
- `GET /health` (`PUBLIC`) — Health check (`uptimeSeconds`, `timestamp`).
- `POST /api/v1/auth/login` (`PUBLIC`, rate-limited `10/min`, `LoginRequestSchema`) — Returns `{ token, user }`.
- `GET /api/v1/auth/me` (`ADMIN_JWT`) — Returns `req.user`.

## 2. Bookings (`/api/v1/bookings`)
- `POST /api/v1/bookings` (`PUBLIC`, rate-limited `15/min`, `CreateBookingRequestSchema`) — Creates guest booking (`BKF-YYYYMMDD-XXXXXX`, `PENDING_REVIEW`).
- `GET /api/v1/bookings` (`ADMIN_JWT`, `bookings.view`) — Paginated list (`status`, `search`, `page`, `limit`).
- `GET /api/v1/bookings/:id` (`ADMIN_JWT`, `bookings.view`) — Lookup by `bookingId`.
- `PATCH /api/v1/bookings/:id/status` (`ADMIN_JWT`, `bookings.manage`) — Updates status, `assignedCarrier`, `carrierTrackingNumber`, appends `statusHistory`, logs `AuditLog`, queues Sheets sync.

## 3. Pricing (`/api/v1/pricing` — Admin Only)
- `GET /api/v1/pricing/rates` (`ADMIN_JWT`, `pricing.view`)
- `POST /api/v1/pricing/rates` (`ADMIN_JWT`, `pricing.create`, `CreatePricingRuleSchema`)
- `PATCH /api/v1/pricing/rates/:id` (`ADMIN_JWT`, `pricing.update`)
- `POST /api/v1/pricing/calculate` (`ADMIN_JWT`, `pricing.calculate`, `PricingCalculateRequestSchema`)

## 4. Customers (`/api/v1/customers`)
- `POST /api/v1/customers/register` (`PUBLIC`, `5/min`, `CustomerRegistrationSchema`) — Returns `201` or `503` if DB offline.
- `GET /api/v1/customers/verify-token` (`PUBLIC`, `10/min`, query `token`)
- `POST /api/v1/customers/setup-password` (`PUBLIC`, `5/min`, `PasswordSetupSchema`)
- `POST /api/v1/customers/login` (`PUBLIC`, `10/min`, `CustomerLoginSchema`) — Sets `bookify_customer_token` (1h) & `bookify_customer_refresh` (7d) HttpOnly cookies + returns tokens.
- `POST /api/v1/customers/refresh` (`verifyCsrfOrigin`) — Rotates refresh token & detects JTI replay.
- `POST /api/v1/customers/logout` (`verifyCsrfOrigin`) — Increments `tokenVersion` & clears cookies.
- `GET /api/v1/customers/me` (`CUSTOMER_JWT`)
- `PATCH /api/v1/customers/address` (`verifyCsrfOrigin`, `CUSTOMER_JWT`, `CustomerAddressUpdateSchema`)
- `POST /api/v1/customers/bookings` (`verifyCsrfOrigin`, `CUSTOMER_JWT`, `CustomerParcelBookingSchema`)
- `GET /api/v1/customers/bookings` (`CUSTOMER_JWT`)
- `GET /api/v1/customers/bookings/today` (`CUSTOMER_JWT`, query `date`)
- `GET /api/v1/customers/bookings/export/excel` (`CUSTOMER_JWT`, query `date`) — Streams `.xlsx`.
- `GET /api/v1/customers/bookings/:id` (`CUSTOMER_JWT`) — IDOR-isolated by `customerId`.
- `GET /api/v1/customers/admin`, `GET /api/v1/customers/admin/:id`, `PATCH /api/v1/customers/admin/:id/approve`, `PATCH /api/v1/customers/admin/:id/reject`, `PATCH /api/v1/customers/admin/:id/suspend` (`ADMIN_JWT`, `SUPER_ADMIN` | `OPERATIONS`).

## 5. Leads, Documents, Blogs, Sheets, Notifications & Next.js API
- **Leads:** `POST /api/v1/leads/connect` (`15/min`), `POST /api/v1/leads/visitor` (`20/min`), `GET /api/v1/leads` (`leads.view`).
- **Documents:** `GET /api/v1/documents/public`, `GET /api/v1/documents` (`documents.view`), `POST /api/v1/documents` (`documents.manage`), `PATCH /api/v1/documents/:id/verification` (`documents.manage`).
- **Blogs:** `GET /api/v1/blogs`, `GET /api/v1/blogs/:slug`, `GET /api/v1/blogs/admin/all` (`blogs.manage`), `POST /api/v1/blogs` (`blogs.manage`).
- **Sheets:** `GET /api/v1/sheets/jobs` (`sheets.sync`), `POST /api/v1/sheets/jobs/:id/retry` (`sheets.sync`).
- **Notifications:** `GET /api/v1/notifications`, `GET /api/v1/notifications/unread-count`, `PATCH /api/v1/notifications/mark-all-read`, `PATCH /api/v1/notifications/:id/read` (`ADMIN_JWT`, all 4 staff roles).
- **Next.js API:** `POST /api/send-whatsapp` (`apps/web/app/api/send-whatsapp/route.ts`).
