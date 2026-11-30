# 02 — Repository Structure

## 1. Workspace Topology (`VERIFIED_SOURCE`)
- **Type:** Monorepo using `pnpm-workspace.yaml` (`apps/*`, `packages/*`) and `package.json` npm workspaces (`apps/*`, `packages/*`).
- **Applications:**
  - `apps/api` (`@bookify/api`): Express.js + TypeScript REST API & Socket.IO server (port `5000`).
  - `apps/web` (`@bookify/web`): Next.js 15 App Router web application (port `3000`).
- **Shared Packages:**
  - `packages/shared-types` (`@bookify/shared-types`): TypeScript domain interfaces (`IBooking`, `ICustomer`, `IPricingRule`, `ILead`, `IUser`, `INotification`, `IAuditLog`, etc.).
  - `packages/validation` (`@bookify/validation`): Zod schemas (`CreateBookingRequestSchema`, `CustomerRegistrationSchema`, `CustomerParcelBookingSchema`, `PricingCalculateRequestSchema`, etc.).
  - `packages/translations` (`@bookify/translations`): `enTranslations` and `hiTranslations` dictionaries.
- **Infrastructure & Scripts:**
  - `infrastructure/docker/`: `Dockerfile.api`, `Dockerfile.web`, `docker-compose.yml`.
  - `scripts/`: `dev.mjs`, `dev-polling.sh`, `test-scale-carousel.mjs`, `test_stack_autoplay.ts`.
  - `docs/`: `ARCHITECTURE_DECISION_RECORD.md`, `CODEBASE_AUDIT_AND_REQUIREMENTS.md`, `CREDENTIALS_SETUP_GUIDE.md`.
- **Unmounted Reference Artifacts:**
  - `scalecode_reference/` & `scalecode.zip`: Standalone Embla Carousel Scale React reference project (not in workspaces).

## 2. Excluded Directories
- `node_modules/` (third-party dependencies)
- `.git/` (git object database)
- `apps/web/.next/` and `.next/` (Next.js build/dev cache)
- `dist/` (TypeScript compiled outputs)
- `software-context-audit/` (audit output directory)
