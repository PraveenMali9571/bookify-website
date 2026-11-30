# 17 — External Services & Integrations

Machine-readable inventory in [`integrations.json`](./integrations.json) (`INT-0001` through `INT-0008`).

| ID | Provider | SDK / Mechanism | Status | Source |
| :--- | :--- | :--- | :--- | :--- |
| `INT-0001` | MongoDB / MongoDB Atlas | `mongoose ^8.8.2` | `CONFIGURED` | `apps/api/src/config/database.ts` |
| `INT-0002` | Google Sheets API v4 | `googleapis ^144.0.0` (JWT Service Account) | `CONFIGURED` | `apps/api/src/modules/sheets/sheets.service.ts` |
| `INT-0003` | Socket.IO | `socket.io` / `socket.io-client ^4.8.4` | `VERIFIED_TEST` | `apps/api/src/modules/notifications/socket.server.ts` |
| `INT-0004` | Meta WhatsApp Cloud API v21.0 | `fetch` (`graph.facebook.com`) | `CONFIGURED_OPTIONAL` | `apps/web/app/api/send-whatsapp/route.ts` |
| `INT-0005` | WhatsApp Click-to-Chat | `https://wa.me/91...` | `VERIFIED_SOURCE` | `apps/web/lib/shipping.ts` |
| `INT-0006` | Google Maps Embed | `<iframe>` | `VERIFIED_SOURCE` | `apps/web/components/site/site-footer.tsx` |
| `INT-0007` | India Post Adapter | Stub (`ENABLE_INDIA_POST_INTEGRATION`) | `DISABLED_BY_FLAG` | `apps/api/src/modules/carriers/adapters/india-post.adapter.ts` |
| `INT-0008` | Indian Railways PMS Adapter | Stub (`ENABLE_RAILWAY_INTEGRATION`) | `DISABLED_BY_FLAG` | `apps/api/src/modules/carriers/adapters/railway.adapter.ts` |
