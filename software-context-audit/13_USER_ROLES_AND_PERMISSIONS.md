# 13 — User Roles & Permissions

Source of truth: `packages/shared-types/src/index.ts` and `apps/api/src/modules/auth/auth.service.ts`. Machine-readable matrix in [`permissions.json`](./permissions.json).

## 1. Role-Permission Matrix (`VERIFIED_SOURCE`)
| Role | Permissions |
| :--- | :--- |
| `SUPER_ADMIN` | All 16 permissions (`pricing.*`, `bookings.*`, `leads.*`, `documents.*`, `blogs.manage`, `users.manage`, `sheets.sync`, `audit.view`) + bypasses `requireRole` and `requirePermission` checks |
| `OPERATIONS` | `bookings.view`, `bookings.manage`, `leads.view`, `leads.manage`, `documents.view`, `sheets.sync`, plus `/customers/admin/*` |
| `PRICING_OFFICER` | `pricing.view`, `pricing.calculate`, `pricing.create`, `pricing.update`, `pricing.history.view` |
| `CONTENT_EDITOR` | `blogs.manage`, `documents.view` |
| `CUSTOMER` (Portal) | Separate JWT domain (`CUSTOMER_AUTH`): `/customers/me`, `/customers/address`, `/customers/bookings*` (strictly isolated to own `customerId`) |

## 2. Note on Notifications
- `apps/api/src/modules/notifications/notification.routes.ts` and `socket.server.ts` allow all 4 staff roles (`SUPER_ADMIN`, `OPERATIONS`, `PRICING_OFFICER`, `CONTENT_EDITOR`) to read/acknowledge admin notifications.
