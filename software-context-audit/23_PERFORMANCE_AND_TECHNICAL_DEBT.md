# 23 — Performance & Technical Debt

## 1. Performance Observations (`VERIFIED_SOURCE` — Not Benchmarked)
- **Unbounded In-Memory Rate Limiter (`apps/api/src/middleware/rateLimiter.middleware.ts`):** `requestCounts` `Map` never prunes expired IP entries.
- **Unbounded Lead Query (`apps/api/src/modules/leads/lead.controller.ts`):** `LeadModel.find().sort({ createdAt: -1 })` has no pagination/limit.
- **Google Sheets Full-Column Read (`apps/api/src/modules/sheets/sheets.service.ts`):** `upsertCustomerRow` and `appendStatusHistoryRow` fetch entire column `A:A` on every sync operation to check existence/row index.

## 2. Technical Debt & Duplication
- **Dual UI Component Libraries:** Both `apps/web/components/clay/clay.tsx` and `apps/web/components/ui/Clay*.tsx` exist with overlapping names (`ClayCard`, `ClayButton`, `ClayInput`, `ClaySelect`, `ClayBadge`, `ClaySectionHeader`, `ClayStatCard`).
- **Dual i18n Systems:** `apps/web/i18n/LanguageContext.tsx` bridges `@bookify/translations` (`useLanguage`) and `apps/web/lib/i18n.tsx` (`useLang`).
- **Duplicate Cookie Parsing:** `apps/api/src/app.ts` defines an inline cookie parser while `apps/api/src/middleware/cookieParser.middleware.ts` sits unused.
- **Dead/Unreferenced Files:** `BookingForm.tsx`, `WhatsAppModal.tsx`, `Navbar.tsx`, `Footer.tsx`, `VisitorLeadPopup.tsx`, `scalecode_reference/`.
