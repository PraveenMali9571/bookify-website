# 22 — Testing & Quality Assurance

Machine-readable test register in [`tests.json`](./tests.json) (`TEST-0001` through `TEST-0008`).

## Executed Isolated Tests (`VERIFIED_TEST` — Run on 2026-11-26)
1. `./apps/api/node_modules/.bin/tsx --test apps/api/tests/customer-auth-jwt.test.ts` -> **8/8 PASSED** (JWT isolation, cookies, refresh rotation, replay detection, CSRF).
2. `./apps/api/node_modules/.bin/tsx --test apps/api/tests/customer-booking-enhancement.test.ts` -> **4/4 PASSED** (address isolation, custom fields validation).
3. `./apps/api/node_modules/.bin/tsx --test apps/api/tests/notification-socket.test.ts` -> **1/1 PASSED** (Socket.IO auth & idempotent notification delivery).
4. `./apps/api/node_modules/.bin/tsx --test apps/api/tests/customer-storage-sync.test.ts` -> **2/3 PASSED, 1 FAILED** (`Scenario A/C/D/E/F/G` failed at line 217: expected `storedJobs[0].status === 'FAILED'`, got `'PENDING'` because `ENV.GOOGLE_SPREADSHEET_ID` was unset in root `.env` context).
5. `./apps/api/node_modules/.bin/tsx --test apps/web/lib/india-post-retail-tariffs.test.ts` -> **6/6 PASSED** (`S.O. 4241(E)` slabs, volumetric weight, validation).
6. `node scripts/test-scale-carousel.mjs` -> **PASSED** (Embla scale/opacity tween math & viewports).
7. `./apps/api/node_modules/.bin/tsx scripts/test_stack_autoplay.ts` -> **29/29 PASSED** (Stack autoplay timer lifecycle).

## Not Executed
- `apps/api/src/test_e2e_integration.ts`: Connects to live MongoDB Unix socket and calls `deleteMany({})` on collections; skipped per read-only audit rules.
- `apps/api/package.json` `"test"` script is a placeholder echo (`"Running API tests..."`).
