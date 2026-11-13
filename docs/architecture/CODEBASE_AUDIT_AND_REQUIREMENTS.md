# Codebase Audit & Requirements Matrix (Phase 0)

## 1. Codebase Audit Summary
- **Directory Inspected:** `/home/praveenmali/Documents/postofficefranchise/Bookify-website`
- **Initial State:** Brand new repository initialization (no legacy Go code or deprecated files present).
- **Node.js Environment:** v25.9.0 with npm 11.12.1.
- **Git State:** Initialized empty repository on `master`/`main`.
- **Verdict:** Clean slate implementation adhering directly to the approved Modular Monorepo Architecture specification.

## 2. Requirements Matrix & Mapping

| Feature Area | Architectural Component | Access Level | Data Store / Integration |
|---|---|---|---|
| Public Website & SEO | `apps/web/app/(public)` | Public | Next.js SSR + Metadata |
| Bilingual Support | `apps/web/i18n` + `packages/translations` | Public / Admin | Dictionary & MongoDB |
| Public Booking Submission | `apps/api/src/modules/bookings` | Public Submit / Admin Review | MongoDB (`bookings`) |
| Lead & Connect Form | `apps/api/src/modules/leads` | Public Submit / Admin Review | MongoDB (`leads`) |
| Visitor Lead Popup | `apps/web/components/common/VisitorLeadPopup.tsx` | Public (Session-capped) | MongoDB (`website_visitors`) |
| WhatsApp Multi-Contact | `apps/web/components/common/WhatsAppModal.tsx` | Public | Direct WhatsApp API links |
| Admin Authentication & RBAC | `apps/api/src/modules/auth` & `users` | Protected (JWT/Session) | MongoDB (`users`, `roles`) |
| **Retail Rate Chart** | `apps/api/src/modules/pricing/rates` | **Admin / Staff Only** | MongoDB (`pricing_rules`) |
| **Volumetric & Retail Calculator** | `apps/api/src/modules/pricing/calculator` | **Admin / Staff Only** | Backend Pricing Service |
| Google Sheets Sync | `apps/api/src/modules/sheets` | Background Worker / Admin | Google Sheets API v4 |
| Business Document Management | `apps/api/src/modules/documents` | Public (Verified) / Admin | Private Storage / DB |
| Bilingual Blog CMS | `apps/api/src/modules/blogs` | Public Read / Admin Write | MongoDB (`blogs`) |
| Carrier Adapters | `apps/api/src/modules/carriers` | Backend Internal | India Post / Railway / Courier |
| Audit Logging | `apps/api/src/modules/audit` | Admin Only | MongoDB (`audit_logs`) |

## 3. Pending Business Decisions Log

1. **Carrier Authorizations:** Formal India Post and Indian Railways API credentials are currently pending verification. Adapter stubs are architected with sandbox guards to prevent false public claims.
2. **Staff Permission Hierarchy:** Initial default admin roles configured for SuperAdmin, OperationsManager, and PricingOfficer.
3. **Retail Tariff Source:** Configurable through the admin pricing module without requiring code redeployments.
4. **Google Sheets Destination:** Requires Google Cloud Service Account with Editor privileges on the target Spreadsheet ID.

