# 01 — Project Overview & Product Context

## 1. Project Identity (`VERIFIED_SOURCE`)
- **Name:** Bookify (`bookify-monorepo`)
- **Business Unit:** Booking Spot (Proprietorship, Proprietor: Chetan Mali — `apps/web/components/site/our-registrations-section.tsx`)
- **Location:** 128, Gali No. 2, Chandra Colony, Pratap Nagar, Old RTO, Udaipur, Rajasthan – 313001, India (`apps/web/components/site/site-footer.tsx`)
- **Registrations Displayed (`VERIFIED_SOURCE`):** UDYAM-RJ-33-0145948 (MSME Micro), GSTIN `08HYZPM7158D1ZJ`, Sanstha Aadhaar `8006230066000220`.

## 2. Product Purpose & Business Domain
- **Confirmed Behavior (`VERIFIED_SOURCE`):**
  - Public bilingual (English & हिन्दी) web presence for Udaipur parcel, document, and courier shipping assistance.
  - Public India Post retail tariff schedule (`S.O. 4241(E)`) and interactive volumetric/chargeable weight calculator (`/rate-chart`).
  - Lead capture via `/contact`, `/business-shipping`, `ShipmentInquiryCard`, `WhatsAppInquiryModal`, and `VisitorPopup`.
  - Authenticated Business/Regular Customer Portal (`/customer/*`) for self-registration, admin approval, password setup, daily sequential parcel booking (`#001`, `#002`... IST-scoped), printable consignment slips, batch slip printing, and zero-dependency OpenXML `.xlsx` daily register export.
  - Operations Admin Console (`/admin/*`) for customer approval/rejection/suspension, booking status/AWB management, confidential internal pricing rules & calculator, lead viewing, and real-time Socket.IO notifications.

## 3. User Personas
1. **Individual / Walk-in Shipper:** Checks rates, sends WhatsApp/contact inquiries.
2. **Shop / Online Seller / B2B Merchant (Customer Portal):** Registers account, awaits admin approval (`BK-CUS-XXXXXX`), books daily consignments, prints slips, exports `.xlsx` registers.
3. **Operations Staff (`OPERATIONS`):** Reviews customer registrations, approves/rejects/suspends accounts, manages booking statuses and AWB numbers, views leads.
4. **Pricing Officer (`PRICING_OFFICER`):** Manages internal `PricingRule` slabs and runs internal `POST /pricing/calculate`.
5. **Content Editor (`CONTENT_EDITOR`):** Manages bilingual blogs (`blogs.manage`).
6. **Super Admin (`SUPER_ADMIN`):** Full unrestricted access to all admin modules.

## 4. Current Implementation Limitations (`VERIFIED_SOURCE`)
- India Post and Indian Railways carrier adapters are disabled stubs (`ENABLE_INDIA_POST_INTEGRATION=false`, `ENABLE_RAILWAY_INTEGRATION=false`).
- Admin Blog CMS UI (`/admin/blogs`) and Admin Documents UI (`/admin/documents`) do not exist.
- Admin Audit Logs page (`/admin/audit-logs`) displays hardcoded mock data.
- No automated CI/CD pipeline or Kubernetes/Terraform manifests exist.
