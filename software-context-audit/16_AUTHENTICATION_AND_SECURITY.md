# 16 — Authentication, Authorization & Security

## 1. Security Architecture (`VERIFIED_SOURCE`)
- **Dual Isolated JWT Domains:**
  - **Admin/Staff:** Signed with `ENV.JWT_SECRET` (`7d` expiry), stored in `localStorage` (`bookify_admin_token`), verified by `authenticateJwt` (explicitly rejects `type === 'CUSTOMER_AUTH'`).
  - **Customer Portal:** Signed with `CUSTOMER_JWT_SECRET` (`1h` access, `aud: 'bookify-customer'`, `iss: 'bookify-api'`) and `CUSTOMER_REFRESH_SECRET` (`7d` refresh with `jti` nonce), stored in `HttpOnly` cookies (`bookify_customer_token`, `bookify_customer_refresh`) + Bearer fallback. Verified by `authenticateCustomerJwt` with live DB `status === 'APPROVED'` and `tokenVersion` checks.
- **CSRF Protection:** `verifyCsrfOrigin` (`csrf.middleware.ts`) validates `Origin` / `Referer` against `ALLOWED_ORIGINS` on cookie-authenticated mutations (`/refresh`, `/logout`, `/address`, `/customers/bookings`).
- **Headers & CORS:** `helmet()` + `cors({ credentials: true, origin: [ENV.CORS_ORIGIN, 'http://localhost:3000', 'http://127.0.0.1:3000'] })`.
- **Rate Limiting:** In-memory IP rate limiter on `/auth/login` (`10/min`), `/bookings` (`15/min`), `/leads/connect` (`15/min`), `/leads/visitor` (`20/min`), `/customers/register` (`5/min`), `/customers/verify-token` (`10/min`), `/customers/setup-password` (`5/min`), `/customers/login` (`10/min`).

## 2. Security Findings Register
| ID | Severity | Component | Observed Evidence | Potential Impact |
| :--- | :--- | :--- | :--- | :--- |
| `SEC-0001` | Medium | `apps/api/src/modules/auth/auth.service.ts` | Hardcoded default admin credentials (`admin@bookify.in` / `BookifyAdmin@2026`) used in `seedInitialAdminIfEmpty()` and non-prod offline fallback | Default admin takeover if seeded in prod without password change |
| `SEC-0002` | Medium | `apps/web/app/admin/layout.tsx`, `lib/api.ts` | Admin JWT stored in `localStorage` (`bookify_admin_token`) | XSS could exfiltrate admin JWT |
| `SEC-0003` | Low | `apps/web/app/(customer)/layout.tsx` | Hardcoded fallback `'chetan mali'` / `'BK-CUS-000002'` when `currentCustomer` is null | Brief display of real/sample customer data before profile loads |
| `SEC-0004` | Low | `apps/api/src/middleware/errorHandler.middleware.ts` | Returns `stack: err.stack` when `NODE_ENV !== 'production'` | Stack trace disclosure in non-prod |
| `SEC-0005` | Low | `apps/api/src/modules/bookings/booking.routes.ts` | `PATCH /bookings/:id/status` lacks Zod body validation (`validateRequest`) | Unvalidated `status` / `notes` / `assignedCarrier` passed to service |
| `SEC-0006` | Low | `apps/api/src/modules/customers/customer.service.ts` | `login()` builds `$regex: '^' + cleanId + '$'` without escaping regex metacharacters | ReDoS / regex injection risk on `identifier` |
| `SEC-0007` | Info | `apps/api/src/middleware/rateLimiter.middleware.ts` | In-memory `Map` never evicts expired IPs | Unbounded memory growth under high IP churn |
