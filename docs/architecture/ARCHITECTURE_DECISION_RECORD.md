# Architecture Decision Record (ADR-001)

## Title
Monorepo Modular Monolith Architecture for Bookify (Udaipur Logistics & Parcel Operations)

## Status
Approved

## Context
Bookify operates a parcel, courier, and logistics service based in Udaipur, Rajasthan. The previous Go backend proposal is replaced in favor of a TypeScript full-stack ecosystem to maximize code reuse, developer velocity, unified typing, and end-to-end type safety between frontend, backend, validation, and spreadsheet integrations.

## Decisions

### 1. Monorepo with Modular Monolith
- We adopt an npm workspaces monorepo containing `apps/api` (Express.js + TypeScript), `apps/web` (React/Next.js + Tailwind CSS), and shared libraries (`packages/shared-types`, `packages/validation`, `packages/translations`).
- Each backend module in `apps/api/src/modules/` is self-contained with its own routes, controller, service, repository, and schema. Cross-module calls go through services, never through direct database tampering.

### 2. Frontend Framework
- **Next.js (React 19 / App Router)** is selected for public page SEO, server-side rendering (SSR), open graph metadata, and fast initial page loads for Udaipur local business visibility.
- Claymorphism UI theme with Bookify's Maroon-Cream-Gold color palette.

### 3. Dedicated Backend API
- **Node.js + Express.js + TypeScript** serves as the dedicated REST API.
- Clear separation between public customer endpoints (booking submission, contact enquiry, lead popup) and protected administrative endpoints (rate management, pricing engine, Google Sheets triggers, audit logs).

### 4. Admin-Only Pricing System
- **Strict Isolation:** Public visitors and external crawlers **cannot** access retail rate charts, rate rules, or calculator APIs.
- The pricing engine resides exclusively behind role-based access control (RBAC permissions `pricing.view`, `pricing.calculate`, `pricing.create`, `pricing.update`).
- Volumetric formula: `(Length × Width × Height) / Divisor` where divisor defaults to `5000` (configurable per carrier).
- Chargeable weight = `Math.max(actualWeight, volumetricWeight)`.

### 5. Asynchronous Google Sheets Sync
- Primary source of truth is **MongoDB**.
- Google Sheets acts purely as a synchronized operational replica and reporting export.
- Background sync jobs log sync state and prevent duplicate rows. Google API errors never cause data loss in MongoDB.

### 6. Carrier Integrations
- Modular adapter pattern under `carriers/adapters/` (India Post, Railway, Private Courier).
- Integrations remain disabled until written authorization, verified tariff tables, and API keys are obtained. No unsubstantiated partner claims appear in marketing copy.

### 7. Bilingual System (English + Hindi)
- Dictionary-based translations for UI elements.
- SEO-ready bilingual blogs with Hindi/English slugs and hreflang links.

### 8. WhatsApp & Contact Coordination
- Direct WhatsApp Click-to-Chat integration for numbers `+91 9571612594` and `+91 9166882968`.
- Modal picker allows visitors to choose their preferred coordinator.

