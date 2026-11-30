# 08 — Frontend Routes & Pages

Full machine-readable inventory in [`frontend-routes.json`](./frontend-routes.json) (`PAGE-0001` through `PAGE-0031`).

## 1. Public Routes (`apps/web/app/(public)/*`)
- `/` (`page.tsx`): Hero, India Post Franchise relationship, ScrollStack trust cards, Postal & Bookify Services ScaleCarousel, Team Stack, `ShipmentInquiryCard`, `OurRegistrationsSection`.
- `/about` (`about/page.tsx`): Who We Are, What We Do, Our Commitment, Udaipur desk summary.
- `/services` (`services/page.tsx`): Postal Services & Bookify Customer Services carousels.
- `/booking` (`booking/page.tsx`): Server redirect to `/#connect`.
- `/business-shipping` (`business-shipping/page.tsx`): B2B cards + `ConnectForm`.
- `/contact` (`contact/page.tsx`): 4 coordinator cards + 10-field Connect form.
- `/documents` (`documents/page.tsx`): SSR (`revalidate = 60`) verified public credentials.
- `/rate-chart` (`rate-chart/page.tsx`): Official India Post `S.O. 4241(E)` tariff tables + interactive volumetric calculator.
- `/blogs` (`blogs/page.tsx`): SSR (`revalidate = 60`) published bilingual blog list.
- `/blogs/[slug]` (`blogs/[slug]/page.tsx`): SSR bilingual article detail + `not-found.tsx`.
- `/workflow` (`workflow/page.tsx`): Interactive 5-flow diagram, site map, and 10-phase roadmap.
- `/design-system` (`design-system/page.tsx`): Claymorphism palette, typography, components, and Do/Don't guide.
- `/privacy-policy` & `/terms`: Static legal/compliance pages.

## 2. Customer Portal (`apps/web/app/(customer)/*`)
- **Public Auth Pages:** `/customer/login`, `/customer/register`, `/customer/setup-password`
- **Protected Pages (`CustomerLayout`):** `/customer/dashboard`, `/customer/book`, `/customer/bookings`, `/customer/shipment/[id]`, `/customer/shipment/print-all`

## 3. Admin Console (`apps/web/app/admin/*`)
- **Public:** `/admin/login`
- **Protected (`AdminLayout`):** `/admin`, `/admin/customers`, `/admin/bookings`, `/admin/leads`, `/admin/pricing/rate-chart`, `/admin/pricing/calculator`, `/admin/audit-logs` (`MOCK_DATA_BASED`), `/admin/documents` (**BROKEN LINK / 404 — missing `page.tsx`**).

## 4. Root Special Files
- `apps/web/app/layout.tsx` (JSON-LD `CourierService` + `LanguageProvider` + `SiteHeader` + `SiteFooter` + `VisitorPopup` + `FloatingContact`)
- `apps/web/app/error.tsx`, `apps/web/app/global-error.tsx`, `apps/web/app/robots.ts`, `apps/web/app/sitemap.ts`
