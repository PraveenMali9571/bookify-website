# 06 — Feature Inventory

All 21 features are cataloged in [`features.json`](./features.json) (`FEAT-0001` through `FEAT-0021`).

| ID | Feature | Status | Evidence | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `FEAT-0001` | Public Landing & Brand Showcase | Implemented & Connected | `VERIFIED_SOURCE` | `apps/web/app/(public)/page.tsx` |
| `FEAT-0002` | Bilingual EN/HI Localization | Implemented & Connected | `VERIFIED_SOURCE` | `LanguageContext.tsx` + `lib/i18n.tsx` |
| `FEAT-0003` | Public India Post Rate Chart & Calculator | Implemented & Connected | `VERIFIED_TEST` | `/rate-chart` (contradicts ADR-001/README) |
| `FEAT-0004` | Connect With Us & Business Shipping Lead Capture | Implemented & Connected | `VERIFIED_SOURCE` | `/contact`, `/business-shipping` -> `POST /leads/connect` |
| `FEAT-0005` | Visitor Welcome Lead Popup | Partial | `VERIFIED_SOURCE` | Missing `contactConsent: true` in `visitor-popup.tsx` |
| `FEAT-0006` | WhatsApp Shipment Inquiry & Cloud API | Partial | `VERIFIED_SOURCE` | `/api/send-whatsapp` CRM forward payload mismatched |
| `FEAT-0007` | Public Guest Booking Request | Disconnected | `VERIFIED_SOURCE` | Backend `POST /bookings` exists; `/booking` redirects to `/#connect` |
| `FEAT-0008` | Bilingual SEO Blog CMS | Partial | `VERIFIED_SOURCE` | Public `/blogs` works; no admin blog UI |
| `FEAT-0009` | Business Credentials Display | Partial | `VERIFIED_SOURCE` | Public `/documents` works; `/admin/documents` is 404 |
| `FEAT-0010` | Customer Self-Registration & Admin Approval | Implemented & Connected | `VERIFIED_TEST` | `/customer/register` <-> `/admin/customers` |
| `FEAT-0011` | Customer Password Setup & JWT/Cookie Auth | Implemented & Connected | `VERIFIED_TEST` | 1h access + 7d refresh rotation + replay detection |
| `FEAT-0012` | Customer Portal Parcel Booking | Implemented & Connected | `VERIFIED_TEST` | `/customer/book`, IST daily serial, idempotency |
| `FEAT-0013` | Customer Daily Register & `.xlsx` Export | Implemented & Connected | `VERIFIED_SOURCE` | `/customer/bookings` + `excel.service.ts` |
| `FEAT-0014` | Printable Shipment Slip & Batch Print | Implemented & Connected | `VERIFIED_SOURCE` | `/customer/shipment/[id]` & `print-all` |
| `FEAT-0015` | Admin Staff Authentication & RBAC | Implemented & Connected | `VERIFIED_SOURCE` | `/admin/login` + `auth.routes.ts` |
| `FEAT-0016` | Admin Booking Status & Carrier Management | Implemented & Connected | `VERIFIED_SOURCE` | `/admin/bookings` -> `PATCH /bookings/:id/status` |
| `FEAT-0017` | Admin-Only Pricing Rules & Calculator | Implemented & Connected | `VERIFIED_SOURCE` | `/admin/pricing/*` -> `/api/v1/pricing/*` |
| `FEAT-0018` | Real-Time Admin Notifications (Socket.IO) | Implemented & Connected | `VERIFIED_TEST` | `AdminNotificationCenter.tsx` + `socket.server.ts` |
| `FEAT-0019` | Async Google Sheets Outbox Sync | Implemented & Connected | `VERIFIED_SOURCE` | `sheets.service.ts` (30s worker + backoff) |
| `FEAT-0020` | Admin Audit Logs Viewer | Mock-Data Based | `VERIFIED_SOURCE` | `/admin/audit-logs` renders hardcoded rows |
| `FEAT-0021` | Carrier Adapters (India Post / Railway / Private) | Backend-Only | `VERIFIED_SOURCE` | Stubs in `carriers/adapters/`, no HTTP routes |
