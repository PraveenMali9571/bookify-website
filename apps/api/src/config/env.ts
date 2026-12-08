import dotenv from 'dotenv';

dotenv.config();

const rawPrivateKey =
  process.env.GOOGLE_SHEETS_PRIVATE_KEY ||
  process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY ||
  process.env.GOOGLE_PRIVATE_KEY ||
  '';

export const ENV = {
  PORT: process.env.PORT ? parseInt(process.env.PORT, 10) : 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  API_PREFIX: process.env.API_PREFIX || '/api/v1',
  CORS_ORIGIN: process.env.CORS_ORIGIN || 'http://localhost:3000',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/bookify_dev',
  JWT_SECRET: process.env.JWT_SECRET || 'bookify_default_jwt_secret_change_in_production!',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  GOOGLE_SERVICE_ACCOUNT_EMAIL: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || '',
  GOOGLE_PRIVATE_KEY: rawPrivateKey.replace(/\\n/g, '\n'),
  GOOGLE_SPREADSHEET_ID:
    process.env.GOOGLE_SHEETS_SPREADSHEET_ID || process.env.GOOGLE_SPREADSHEET_ID || '',
  GOOGLE_SHEETS_CUSTOMERS_TAB:
    process.env.GOOGLE_SHEETS_CUSTOMERS_TAB || 'Customer Registrations',
  GOOGLE_SHEETS_STATUS_HISTORY_TAB:
    process.env.GOOGLE_SHEETS_STATUS_HISTORY_TAB || 'Status History',
  ENABLE_INDIA_POST_INTEGRATION: process.env.ENABLE_INDIA_POST_INTEGRATION === 'true',
  INDIA_POST_BASE_URL:
    (process.env.INDIA_POST_BASE_URL || 'https://test.cept.gov.in/beextcustomer').replace(/\/+$/, ''),
  INDIA_POST_USERNAME: process.env.INDIA_POST_USERNAME || '',
  INDIA_POST_PASSWORD: process.env.INDIA_POST_PASSWORD || '',
  INDIA_POST_TIMEOUT_MS: process.env.INDIA_POST_TIMEOUT_MS
    ? parseInt(process.env.INDIA_POST_TIMEOUT_MS, 10)
    : 10000,
  ENABLE_RAILWAY_INTEGRATION: process.env.ENABLE_RAILWAY_INTEGRATION === 'true',
  SUPPORT_PHONE_1: process.env.SUPPORT_PHONE_1 || '+919571612594',
  SUPPORT_PHONE_2: process.env.SUPPORT_PHONE_2 || '+919166882968',
  SUPPORT_EMAIL: process.env.SUPPORT_EMAIL || 'support@bookify.in',
};
