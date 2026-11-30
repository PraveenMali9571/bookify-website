# 05 — Complete File Inventory

- **Total Discovered In-Scope Files:** `214` (full machine-readable catalog in [`files.json`](./files.json))
- **Inspected Source / Config / Test / Doc Files:** `190`
- **Metadata-Only Files (Binary assets, `.tsbuildinfo`, `next-env.d.ts`, `.env*`):** `24`
- **Excluded Directories:** `node_modules/`, `.git/`, `apps/web/.next/`, `dist/`, `.turbo/`, `software-context-audit/`

## Potentially Unused, Legacy, or Unreferenced Files (`VERIFIED_SOURCE`)
| File | Status | Evidence |
| :--- | :--- | :--- |
| `apps/api/src/middleware/cookieParser.middleware.ts` | Unreferenced | `app.ts` uses an inline cookie parser; this file is never imported |
| `apps/web/components/common/WhatsAppModal.tsx` | Legacy / Unreferenced | Superseded by `WhatsAppDialog` -> `WhatsAppInquiryModal` |
| `apps/web/components/common/Navbar.tsx` | Unreferenced Shim | Re-exports `SiteHeader as Navbar`, not imported |
| `apps/web/components/common/Footer.tsx` | Unreferenced Shim | Re-exports `SiteFooter as Footer`, not imported |
| `apps/web/components/common/VisitorLeadPopup.tsx` | Unreferenced Shim | Re-exports `VisitorPopup as VisitorLeadPopup`, not imported |
| `apps/web/components/forms/BookingForm.tsx` | Unreferenced | `/booking` redirects to `/#connect`; not imported anywhere |
| `scalecode_reference/*` & `scalecode.zip` | Reference Only | Standalone CRA Embla reference project outside workspaces |

See [`files.json`](./files.json) for the complete 214-file inventory (`FILE-0001` through `FILE-0214`).
