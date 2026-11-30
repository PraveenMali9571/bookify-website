# 00 — AI CONTEXT MASTER: Bookify Monorepo

> **Audit Timestamp:** 2026-11-26T18:53:00+05:30  
> **Git Branch:** `master` | **Commit:** `f689c5b08b3e2b132cdc018e6580daae6c06f500`  
> **Working Tree:** Dirty (pre-existing user modifications & untracked files preserved; audit artifacts only in `software-context-audit/`)

## 1. Project Identity & Purpose
- **Project Name:** Bookify (`bookify-monorepo` v1.0.0)
- **Domain:** Parcel, Courier & Postal Logistics Coordination (Udaipur, Rajasthan, India)
- **Product Purpose (`VERIFIED_SOURCE`):** A bilingual (English + हिन्दी) web platform, customer self-service parcel booking portal, and operations admin console for Bookify (an independent logistics desk and authorized India Post franchise partner in Udaipur).
- **Monorepo Structure:** `pnpm` / `npm` workspaces with 2 applications (`apps/api`, `apps/web`) and 3 shared packages (`packages/shared-types`, `packages/validation`, `packages/translations`), plus `infrastructure/docker/` and `scripts/`.

## 2. System Architecture & Stack Summary
- **Frontend (`@bookify/web`):** Next.js `^15.0.3` (App Router), React `^19.0.0`, TypeScript `^5.7.0`, Tailwind CSS `^3.4.15`, `embla-carousel-react`, `motion`, `lucide-react`, `socket.io-client ^4.8.4`.
- **Backend (`@bookify/api`):** Node.js (v22), Express `^4.21.1` Modular Monolith, TypeScript `^5.7.0`, Mongoose `^8.8.2`, Socket.IO `^4.8.4`, `googleapis ^144.0.0`, `bcryptjs`, `jsonwebtoken`, `zod ^3.23.8`, `helmet`, `cors`, `morgan`.
- **Database:** MongoDB / MongoDB Atlas via Mongoose (`bufferCommands: false`). Note: Legacy/public modules (`bookings`, `pricing`, `leads`, `documents`, `blogs`) have in-memory RAM fallbacks when MongoDB is offline; `customers` and `notifications` fail fast with HTTP `503` (`DatabaseUnavailableError`).
- **Real-time:** Socket.IO server (`apps/api/src/modules/notifications/socket.server.ts`) authenticating Admin JWTs into room `admin:notifications`.
- **Async Background Worker:** Google Sheets outbox worker (`apps/api/src/modules/sheets/sheets.service.ts`) polling every `30000ms` with exponential backoff (max 5 attempts).

## 3. Application Boundaries & User Roles
| Role | Auth Mechanism | Portal / Scope | Source |
| :--- | :--- | :--- | :--- |
| `PUBLIC` | None | Public marketing pages, `/rate-chart`, `/blogs`, `/documents`, `/contact`, `/customer/register` | `apps/web/app/(public)/*` |
| `CUSTOMER` | `CUSTOMER_JWT_SECRET` (`1h` access + `7d` refresh in HttpOnly cookies + Bearer fallback) | `/customer/dashboard`, `/customer/book`, `/customer/bookings`, `/customer/shipment/[id]`, `/customer/shipment/print-all` | `apps/api/src/middleware/customerAuth.middleware.ts` |
| `SUPER_ADMIN` | `ENV.JWT_SECRET` (`7d` Bearer JWT in `localStorage`) | Full `/admin/*` access (all 16 permissions) | `apps/api/src/modules/auth/auth.service.ts` |
| `OPERATIONS` | `ENV.JWT_SECRET` | `bookings.*`, `leads.*`, `documents.view`, `sheets.sync`, `/customers/admin/*` | `apps/api/src/modules/auth/auth.service.ts` |
| `PRICING_OFFICER` | `ENV.JWT_SECRET` | `pricing.view`, `pricing.calculate`, `pricing.create`, `pricing.update`, `pricing.history.view` | `apps/api/src/modules/auth/auth.service.ts` |
| `CONTENT_EDITOR` | `ENV.JWT_SECRET` | `blogs.manage`, `documents.view` | `apps/api/src/modules/auth/auth.service.ts` |

## 4. Critical Source-of-Truth Files
- **API Entry & App:** `apps/api/src/server.ts`, `apps/api/src/app.ts`, `apps/api/src/config/env.ts`
- **Shared Contracts:** `packages/shared-types/src/index.ts`, `packages/validation/src/index.ts`, `packages/translations/src/index.ts`
- **Auth & RBAC:** `apps/api/src/middleware/auth.middleware.ts`, `apps/api/src/middleware/customerAuth.middleware.ts`, `apps/api/src/middleware/rbac.middleware.ts`, `apps/api/src/middleware/csrf.middleware.ts`
- **Customer & Booking Core:** `apps/api/src/modules/customers/customer.service.ts`, `apps/api/src/modules/bookings/booking.service.ts`, `apps/api/src/modules/counters/counter.service.ts`, `apps/api/src/modules/bookings/excel.service.ts`
- **Frontend API Client & i18n:** `apps/web/lib/api.ts`, `apps/web/i18n/LanguageContext.tsx`, `apps/web/lib/i18n.tsx`, `apps/web/lib/india-post-retail-tariffs.ts`

## 5. Key Findings, Discrepancies & Incomplete Features
1. **Documentation vs. Code Discrepancy (`CONFLICTING`):** `README.md` and `ADR-001` claim the retail rate chart and volumetric calculator are strictly hidden from public visitors. However, `/rate-chart` (`apps/web/app/(public)/rate-chart/rate-chart-client.tsx`) exposes a full public India Post `S.O. 4241(E)` tariff table and interactive volumetric calculator.
2. **Broken Admin Route (`404`):** `apps/web/app/admin/layout.tsx` links to `/admin/documents`, which has no `page.tsx`.
3. **Mock-Data Page (`MOCK_DATA_BASED`):** `apps/web/app/admin/audit-logs/page.tsx` calls `/api/v1/auth/me` and renders 2 hardcoded mock rows (no `GET /audit-logs` endpoint exists).
4. **Silent Lead Forward Mismatch (`PARTIAL`):** `apps/web/app/api/send-whatsapp/route.ts` forwards to `POST /api/v1/leads/connect` with mismatched keys (`fullName`, `mobileNumber`, `agreeConsent`) instead of `CreateLeadRequestSchema` keys (`name`, `mobile`, `contactConsent`), silently failing validation.
5. **Visitor Popup Validation Mismatch (`PARTIAL`):** `apps/web/components/site/visitor-popup.tsx` omits `contactConsent: true` when calling `POST /api/v1/leads/visitor`.
6. **Customer Layout & Shipment Slip (`VERIFIED_SOURCE`):** `apps/web/app/(customer)/layout.tsx` falls back to `'Customer'` / `'ग्राहक'` when `currentCustomer` is null (no hardcoded customer fallback). `apps/web/components/shipment/ShipmentSlip.tsx` is the canonical single/batch slip renderer with vintage SVG border, optional business branding snapshot, and backend A4 PDF generation (`pdf.service.ts`) + Excel persistence (`localStorage.service.ts`).
7. **Unreferenced/Legacy Files:** `apps/api/src/middleware/cookieParser.middleware.ts`, `apps/web/components/forms/BookingForm.tsx`, `apps/web/components/common/WhatsAppModal.tsx`, `scalecode_reference/`.

## 6. Evidence Classification Legend
- `VERIFIED_SOURCE`: Confirmed directly from source code.
- `VERIFIED_TEST`: Confirmed via executed unit/script test in this audit.
- `VERIFIED_RUNTIME`: Confirmed via live runtime observation.
- `CONFIGURED`: Configuration exists, runtime not verified.
- `DOCUMENTED_ONLY`: Found only in documentation.
- `PARTIAL` / `DISCONNECTED` / `CONFLICTING` / `INFERRED` / `UNKNOWN`.

## 7. Documentation Index
- [01_PROJECT_OVERVIEW.md](./01_PROJECT_OVERVIEW.md) | [02_REPOSITORY_STRUCTURE.md](./02_REPOSITORY_STRUCTURE.md) | [03_SYSTEM_ARCHITECTURE.md](./03_SYSTEM_ARCHITECTURE.md)
- [04_TECHNOLOGY_AND_DEPENDENCIES.md](./04_TECHNOLOGY_AND_DEPENDENCIES.md) | [05_COMPLETE_FILE_INVENTORY.md](./05_COMPLETE_FILE_INVENTORY.md) | [06_FEATURE_INVENTORY.md](./06_FEATURE_INVENTORY.md)
- [07_BACKEND_API_REFERENCE.md](./07_BACKEND_API_REFERENCE.md) | [08_FRONTEND_ROUTES_AND_PAGES.md](./08_FRONTEND_ROUTES_AND_PAGES.md) | [09_UI_COMPONENT_INVENTORY.md](./09_UI_COMPONENT_INVENTORY.md)
- [10_BACKEND_MODULES_AND_FUNCTIONS.md](./10_BACKEND_MODULES_AND_FUNCTIONS.md) | [11_DATABASE_SCHEMA_AND_RELATIONSHIPS.md](./11_DATABASE_SCHEMA_AND_RELATIONSHIPS.md) | [12_BUSINESS_RULES.md](./12_BUSINESS_RULES.md)
- [13_USER_ROLES_AND_PERMISSIONS.md](./13_USER_ROLES_AND_PERMISSIONS.md) | [14_END_TO_END_WORKFLOWS.md](./14_END_TO_END_WORKFLOWS.md) | [15_STATE_MACHINES.md](./15_STATE_MACHINES.md)
- [16_AUTHENTICATION_AND_SECURITY.md](./16_AUTHENTICATION_AND_SECURITY.md) | [17_EXTERNAL_INTEGRATIONS.md](./17_EXTERNAL_INTEGRATIONS.md) | [18_BACKGROUND_JOBS_AND_EVENTS.md](./18_BACKGROUND_JOBS_AND_EVENTS.md)
- [19_CONFIGURATION_AND_ENVIRONMENT.md](./19_CONFIGURATION_AND_ENVIRONMENT.md) | [20_DEVOPS_BUILD_AND_DEPLOYMENT.md](./20_DEVOPS_BUILD_AND_DEPLOYMENT.md) | [21_ERROR_HANDLING_AND_EDGE_CASES.md](./21_ERROR_HANDLING_AND_EDGE_CASES.md)
- [22_TESTING_AND_QA.md](./22_TESTING_AND_QA.md) | [23_PERFORMANCE_AND_TECHNICAL_DEBT.md](./23_PERFORMANCE_AND_TECHNICAL_DEBT.md) | [24_FEATURE_TRACEABILITY_MATRIX.md](./24_FEATURE_TRACEABILITY_MATRIX.md)
- [25_DOCUMENTATION_DISCREPANCIES.md](./25_DOCUMENTATION_DISCREPANCIES.md) | [26_KNOWN_ISSUES_AND_LIMITATIONS.md](./26_KNOWN_ISSUES_AND_LIMITATIONS.md) | [27_AUDIT_COVERAGE_AND_VERIFICATION.md](./27_AUDIT_COVERAGE_AND_VERIFICATION.md)
- [28_DOMAIN_GLOSSARY.md](./28_DOMAIN_GLOSSARY.md) | [29_AI_WORKING_RULES.md](./29_AI_WORKING_RULES.md) | [30_CHANGELOG_AND_AUDIT_METADATA.md](./30_CHANGELOG_AND_AUDIT_METADATA.md)
- Machine-readable JSON inventories: `*.json` | Diagrams: `diagrams/*.mmd`
