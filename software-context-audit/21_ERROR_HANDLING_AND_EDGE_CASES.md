# 21 — Error Handling & Edge Cases

## 1. Backend Error Handling (`VERIFIED_SOURCE`)
- **Global Handler (`apps/api/src/middleware/errorHandler.middleware.ts`):** Logs via `logger.error`, maps `ValidationError` to `400`, defaults to `500`, returns `{ success: false, error, ...(NODE_ENV !== 'production' && { stack }) }`.
- **404 Handler (`app.ts`):** Returns `404` `{ success: false, error: 'Endpoint not found: [METHOD] URL' }`.
- **Zod Validation (`validate.middleware.ts`):** Returns `400` `{ success: false, error: 'Validation failed', details: [...] }`.
- **Database Offline Behavior:**
  - `customers` & `notifications`: Return `503` (`DatabaseUnavailableError`).
  - `bookings`, `pricing`, `leads`, `documents`, `blogs`: Fall back to in-memory arrays/maps (`memoryBookings`, `memoryRules`, `memoryLeads`, `memoryDocs`, `memoryBlogs`).

## 2. Frontend Error Handling (`VERIFIED_SOURCE`)
- **Error Boundaries:** `apps/web/app/error.tsx` and `apps/web/app/global-error.tsx`.
- **API Client (`apps/web/lib/api.ts`):** On `401`, attempts silent `refreshCustomerToken()` for `/customers/*` routes; if refresh fails or for `/admin/*`, clears localStorage and redirects to `/customer/login` or `/admin/login`.
- **Silent Swallowing:** `/api/send-whatsapp` `.catch(() => null)` swallows CRM forward errors; `visitor-popup.tsx` `catch` block shows "Thank you!" even when `submitVisitorLead` fails.
