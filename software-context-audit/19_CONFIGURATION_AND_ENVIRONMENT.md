# 19 — Configuration & Environment Variables

> **Security Note:** Sensitive values are strictly redacted per audit rules.

## 1. Backend (`apps/api/.env` & `apps/api/src/config/env.ts`)
| Variable | Required | Default | Purpose |
| :--- | :--- | :--- | :--- |
| `PORT` | Optional | `5000` | Express HTTP port |
| `NODE_ENV` | Optional | `development` | Runtime mode (`production` disables dev fallbacks & stack traces) |
| `API_PREFIX` | Optional | `/api/v1` | REST API base path |
| `CORS_ORIGIN` | Optional | `http://localhost:3000` | Allowed frontend origin |
| `MONGODB_URI` | Required in prod | `mongodb://127.0.0.1:27017/bookify_dev` | MongoDB connection string |
| `JWT_SECRET` | Required in prod | Hardcoded dev string | Admin JWT signing secret |
| `JWT_EXPIRES_IN` | Optional | `7d` | Admin JWT expiry (note: `auth.service.ts` hardcodes `'7d'`) |
| `CUSTOMER_JWT_SECRET` | Optional | `${ENV.JWT_SECRET}:customer` | Customer access JWT secret |
| `CUSTOMER_REFRESH_SECRET` | Optional | `${CUSTOMER_JWT_SECRET}:refresh` | Customer refresh JWT secret |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL` | Optional | `""` | GCP service account email |
| `GOOGLE_PRIVATE_KEY` | Optional | `""` | GCP private key (also checks `GOOGLE_SHEETS_PRIVATE_KEY`, `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`) |
| `GOOGLE_SPREADSHEET_ID` | Optional | `""` | Target Google Sheet ID (also checks `GOOGLE_SHEETS_SPREADSHEET_ID`) |
| `GOOGLE_SHEETS_CUSTOMERS_TAB` | Optional | `Customer Registrations` | Sheet tab name |
| `GOOGLE_SHEETS_STATUS_HISTORY_TAB` | Optional | `Status History` | Sheet tab name |
| `ENABLE_INDIA_POST_INTEGRATION` | Optional | `false` | Carrier adapter flag |
| `ENABLE_RAILWAY_INTEGRATION` | Optional | `false` | Carrier adapter flag |
| `SUPPORT_PHONE_1`, `SUPPORT_PHONE_2`, `SUPPORT_EMAIL` | Optional | `+919571612594`, `+919166882968`, `support@bookify.in` | Support metadata |

## 2. Frontend (`apps/web/.env.local`)
| Variable | Purpose |
| :--- | :--- |
| `NEXT_PUBLIC_API_URL` | Backend API base URL (default `http://localhost:5000/api/v1`) |
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL (`https://bookify.in`) |
| `NEXT_PUBLIC_WHATSAPP_NUMBER_1`, `NEXT_PUBLIC_WHATSAPP_NUMBER_2` | WhatsApp numbers |
| `NEXT_PUBLIC_CALL_NUMBER_1`, `NEXT_PUBLIC_CALL_NUMBER_2` | Voice support numbers |
| `NEXT_PUBLIC_BOOKIFY_GSTIN` | Optional GSTIN override for shipment slip |
| `WHATSAPP_CLOUD_API_TOKEN`, `WHATSAPP_API_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | Optional Meta WhatsApp Cloud API credentials for `/api/send-whatsapp` |
