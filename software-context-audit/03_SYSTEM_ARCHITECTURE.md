# 03 — System Architecture

## 1. Architectural Style (`VERIFIED_SOURCE`)
- **Backend:** Modular Monolith (`apps/api/src/modules/*`) with strict separation between public, customer-authenticated, and admin-RBAC routes.
- **Frontend:** Next.js 15 App Router with Route Groups `(public)`, `(customer)`, and `admin`, plus one Next.js API route (`/api/send-whatsapp`).
- **Database:** MongoDB via Mongoose ODM (`apps/api/src/config/database.ts`).
- **Real-time:** Socket.IO server attached to the Express HTTP server (`apps/api/src/modules/notifications/socket.server.ts`).
- **Background Sync:** Durable MongoDB Outbox (`GoogleSheetSyncJobModel`) processed immediately and retried via a 30-second `setInterval` worker (`apps/api/src/modules/sheets/sheets.service.ts`).

## 2. Runtime Initialization Sequence (`apps/api/src/server.ts`)
1. Load environment variables (`dotenv.config()` in `env.ts`).
2. Connect to MongoDB (`connectDatabase()`). Note: in non-production, startup continues even if MongoDB is unreachable.
3. If `mongoose.connection.readyState === 1`:
   - `authService.seedInitialAdminIfEmpty()`
   - `pricingService.seedDefaultRulesIfEmpty()`
   - `blogController.seedSampleBlogsIfEmpty()`
   - `sheetsService.startSyncWorker()` (30s interval)
4. Create Express app (`createApp()`) and listen on `0.0.0.0:ENV.PORT` (default `5000`, with `EADDRINUSE` fallback to `ENV.PORT + 1`).
5. Attach Socket.IO server (`initSocketServer(server)`).
6. Register `SIGTERM` / `SIGINT` handlers to stop sync worker, close Socket.IO, and close HTTP server.

## 3. Mermaid Diagrams
All 10 Mermaid diagrams are stored in `software-context-audit/diagrams/`:
- `01_system_context.mmd`
- `02_high_level_architecture.mmd`
- `03_package_dependencies.mmd`
- `04_request_lifecycle.mmd`
- `05_auth_architecture.mmd`
- `06_database_er.mmd`
- `07_background_processing.mmd`
- `08_external_integrations.mmd`
- `09_deployment_topology.mmd`
- `10_state_machines.mmd`
