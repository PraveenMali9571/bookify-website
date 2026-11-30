# 12 — Business Rules

Full machine-readable register in [`business-rules.json`](./business-rules.json) (`RULE-0001` through `RULE-0012`).

| Rule ID | Rule Name | Formula / Condition | Enforcement Location |
| :--- | :--- | :--- | :--- |
| `RULE-0001` | Volumetric Weight | `(L * W * H) / divisor` (default `5000`) | Backend (`pricing.calculator.ts`) & Frontend (`shipping.ts`, `india-post-retail-tariffs.ts`) |
| `RULE-0002` | Chargeable Weight | `Math.max(actualWeightKg, volumetricWeightKg)` | Backend & Frontend |
| `RULE-0003` | Max Single Parcel Weight | `actualWeightKg > 0 && actualWeightKg <= 100` | Backend + Shared Zod (`packages/validation/src/index.ts`) |
| `RULE-0004` | Restricted Items & Terms | `hasRestrictedItems === false && termsAccepted === true` | Backend + Shared Zod |
| `RULE-0005` | COD Amount Rule | If `paymentMode === 'COD'`, `codAmount > 0` | Backend Zod (`CustomerParcelBookingSchema`) & Frontend (`/customer/book`) |
| `RULE-0006` | Custom Reference Fields | Max 20 fields, unique keys, non-reserved keys, `value.length <= 20` | Backend Zod & Frontend (`SectionCustomFields.tsx` max 5 per section × 4 sections) |
| `RULE-0007` | IST Daily Serial | Sequential `1, 2, 3...` per `customerId` per `Asia/Kolkata` `YYYY-MM-DD` | Backend (`counter.service.ts`) |
| `RULE-0008` | Booking Idempotency | Unique `(customerId, idempotencyKey)` returns existing booking (`200`) | Backend (`booking.service.ts` + unique partial index) |
| `RULE-0009` | Customer Approval & Setup | Starts `PENDING_APPROVAL`; approval assigns `BK-CUS-XXXXXX` + 24h SHA-256 token | Backend (`customer.service.ts`) |
| `RULE-0010` | Auth Domain Isolation | Customer JWTs rejected on Admin routes/Socket.IO; Admin JWTs rejected on Customer routes | Backend (`auth.middleware.ts`, `customerAuth.middleware.ts`, `socket.server.ts`) |
| `RULE-0011` | Fail-Fast DB Policy | Customer & Notification services return `503` when MongoDB `readyState !== 1` | Backend (`customer.service.ts`, `notification.service.ts`) |
| `RULE-0012` | Carrier Feature Flags | India Post & Railway adapters disabled unless env flags are `'true'` | Backend (`india-post.adapter.ts`, `railway.adapter.ts`) |
