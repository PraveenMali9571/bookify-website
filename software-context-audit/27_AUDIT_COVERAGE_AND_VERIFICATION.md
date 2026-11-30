# 27 — Audit Coverage & Verification

Machine-readable coverage report: [`audit-coverage.json`](./audit-coverage.json) and [`audit-progress.json`](./audit-progress.json).

## Coverage Summary
- **Total Discovered In-Scope Files:** `214`
- **Inspected Source/Config/Test/Doc Files:** `190` (`100%` of in-scope code/config/test/doc files)
- **Metadata-Only Files:** `24` (binary assets in `apps/web/public/assets/`, `scalecode.zip`, `.tsbuildinfo`, `next-env.d.ts`, `.env*` keys)
- **Pending Files:** `0`
- **Excluded Directories:** `node_modules/`, `.git/`, `apps/web/.next/`, `dist/`, `.turbo/`, `software-context-audit/`
- **Backend Endpoints Documented:** `47` (`46` Express + `1` Next.js API route)
- **Frontend Routes Documented:** `31` (`30` existing/redirecting + `1` broken `/admin/documents` link)
- **Database Models Documented:** `12`
- **Isolated Tests Executed:** `7` of `8` test files/scripts (`50` assertions passed, `1` assertion failed in `customer-storage-sync.test.ts`; `test_e2e_integration.ts` skipped because it mutates a live MongoDB instance).
