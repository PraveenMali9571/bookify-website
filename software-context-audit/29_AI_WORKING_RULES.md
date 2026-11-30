# 29 — AI Working Rules for Future Tasks

Future AI assistants reading this knowledge base MUST follow these rules:
1. **Verify Against Source:** Treat actual executable source code as the primary source of truth; confirm this audit still matches the current files before editing.
2. **Reuse Existing Primitives:** Prefer `apps/web/components/clay/clay.tsx` for public pages, `apps/web/components/ui/Clay*.tsx` for admin/customer pages (or unify carefully if asked), `apps/web/lib/api.ts` for API calls, and `@bookify/validation` / `@bookify/shared-types` for contracts.
3. **Preserve Auth Isolation:** Never mix `ENV.JWT_SECRET` (Admin) and `CUSTOMER_JWT_SECRET` (Customer), and never bypass `authenticateJwt`, `authenticateCustomerJwt`, `verifyCsrfOrigin`, or `requirePermission`.
4. **Preserve Data Integrity:** MongoDB is the primary source of truth; Google Sheets is an async replica. Preserve IST (`Asia/Kolkata`) `dateKey` and atomic `DailyCounterModel` allocation.
5. **Respect Feature Flags:** Keep `ENABLE_INDIA_POST_INTEGRATION` and `ENABLE_RAILWAY_INTEGRATION` disabled unless explicitly authorized.
6. **Do Not Hallucinate:** Report `UNKNOWN` when evidence is absent, and never claim tests pass without executing them.
7. **Minimal Local Changes:** Avoid unrelated refactoring, preserve existing UI/themes unless requested, and do not expose secrets.
