# 26 — Known Issues & Limitations

1. **`/api/send-whatsapp` Lead Forward Mismatch (`VERIFIED_SOURCE`):** `apps/web/app/api/send-whatsapp/route.ts` sends `fullName`, `mobileNumber`, `agreeConsent` to `POST /api/v1/leads/connect`, which fails `CreateLeadRequestSchema` (`name`, `mobile`, `contactConsent`) silently.
2. **`VisitorPopup` Missing Consent Field (`VERIFIED_SOURCE`):** `apps/web/components/site/visitor-popup.tsx` omits `contactConsent: true` when calling `POST /api/v1/leads/visitor`, failing `VisitorLeadRequestSchema` validation.
3. **Broken `/admin/documents` Link (`VERIFIED_SOURCE`):** Linked in `AdminLayout`, no page exists.
4. **Mock `/admin/audit-logs` Page (`VERIFIED_SOURCE`):** No `GET /audit-logs` backend route; UI displays 2 hardcoded rows.
5. **`customer-storage-sync.test.ts` Test Failure (`VERIFIED_TEST`):** Test #3 fails at line 217 when `GOOGLE_SPREADSHEET_ID` is unset in root `.env` context.
6. **Hardcoded Customer Fallback (`VERIFIED_SOURCE`):** `apps/web/app/(customer)/layout.tsx` falls back to `'chetan mali'` / `'BK-CUS-000002'` while profile loads.
7. **Disabled Carrier Adapters (`VERIFIED_SOURCE`):** India Post and Railway adapters are disabled stubs with no HTTP endpoints.
