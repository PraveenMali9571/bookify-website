# 09 — UI Component Inventory

Full machine-readable inventory in [`components.json`](./components.json) (`COMP-0001` through `COMP-0029`).

## 1. Dual UI Kit Architecture (`VERIFIED_SOURCE`)
The frontend has two parallel Claymorphism UI primitive sets:
1. **`apps/web/components/clay/clay.tsx`:** Modern CSS-variable-backed kit (`ClayCard`, `ClayButton`, `ClayInput`, `ClayTextarea`, `ClaySelect`, `ClayField`, `ClayBadge`, `ClayIcon`, `ClaySectionHeader`, `ClayStatCard`, `ClayServiceCard`, plus re-exports of `ScaleCarousel`, `ScrollStack`, `Stack`). Used by `(public)/page.tsx`, `about`, `services`, `contact`, `rate-chart`, `workflow`, `design-system`.
2. **`apps/web/components/ui/Clay*.tsx`:** Earlier `bookify-*` Tailwind class kit (`ClayBadge`, `ClayButton`, `ClayCard`, `ClayInput`, `ClayModal`, `ClaySectionHeader`, `ClaySelect`, `ClayStatCard`, `ClayTable`). Used by `admin/*`, `customer/*`, `business-shipping`, `blogs`, `documents`, `forms/*`.

## 2. Site & Feature Components
- **Site Shell:** `SiteHeader` (`site-header.tsx`), `SiteFooter` (`site-footer.tsx`), `FloatingContact` (`floating-contact.tsx`), `VisitorPopup` (`visitor-popup.tsx`), `WhatsAppDialog` (`whatsapp-dialog.tsx`), `WhatsAppInquiryModal` (`whatsapp-inquiry-modal.tsx`).
- **Landing Sections:** `ShipmentInquiryCard` (`shipment-inquiry-card.tsx`), `OurRegistrationsSection` (`our-registrations-section.tsx`).
- **Admin:** `AdminNotificationCenter` (`components/admin/AdminNotificationCenter.tsx`) — Socket.IO client + browser Notification API + unread badge + popup toast.
- **Forms:** `AddressEditModalForm` (reused in `/customer/book` for both temporary override and permanent profile update), `SectionCustomFields` (up to 5 custom fields per accordion section, max 20 chars/value), `ConnectForm` (used on `/business-shipping`), `BookingForm` (**unreferenced**).
- **Interactive Primitives:** `ScaleCarousel` (Embla 8.6.0 responsive scale/opacity tween), `ScrollStack` (scroll-driven card stacking), `Stack` (`motion/react` spring card deck), `Dialog` (custom context modal).
