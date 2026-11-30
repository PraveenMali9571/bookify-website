# 25 — Documentation Discrepancies

| ID | Documentation Claim | Actual Implementation (`VERIFIED_SOURCE`) | Classification |
| :--- | :--- | :--- | :--- |
| `DISC-0001` | `README.md` & `ADR-001` state retail rate chart & volumetric calculator are strictly hidden from public visitors | `/rate-chart` (`rate-chart-client.tsx` + `india-post-retail-tariffs.ts`) publicly renders India Post `S.O. 4241(E)` rates and interactive volumetric/tariff calculator | `CONFLICTING` |
| `DISC-0002` | `README.md` & `/workflow` list 7 Google Sheets tabs (`Bookings`, `Customers`, `Website Leads`, `Business Enquiries`, `Pickup Requests`, `Payments`, `Daily Reports`) | `sheets.service.ts` & `env.ts` only write to `Bookings`, `Website Leads`, `Customer Registrations`, and `Status History` | `CONFLICTING` |
| `DISC-0003` | `README.md` lists `/booking` as the public Parcel Booking Form | `/booking` (`apps/web/app/(public)/booking/page.tsx`) redirects to `/#connect`; `BookingForm.tsx` is unreferenced | `CONFLICTING` |
| `DISC-0004` | `AdminLayout` (`apps/web/app/admin/layout.tsx`) includes nav link `/admin/documents` | No `/admin/documents/page.tsx` exists (returns `404`) | `CONFLICTING` |
| `DISC-0005` | `workflow/page.tsx` lists Admin Audit Logs, Blog Management, Users & Roles, Reports, Volume Discounts | `/admin/audit-logs` uses mock data; no UI pages exist for Blogs, Users & Roles, Reports, or Volume Discounts | `DOCUMENTED_ONLY` |
