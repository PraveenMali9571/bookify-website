# 24 — Feature Traceability Matrix

Machine-readable traceability matrix in [`traceability.json`](./traceability.json).

| Feature | Role | Route | Component | API | Model | Rule | Test |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `FEAT-0003` | `PUBLIC` | `/rate-chart` | `RateChartClient` | Client-side | None | `RULE-0001`, `RULE-0002` | `TEST-0005` |
| `FEAT-0004` | `PUBLIC` | `/contact` | `ContactPage` | `API-0012` | `MODEL-0006` | `RULE-0004` | None |
| `FEAT-0010` | `CUSTOMER`, `ADMIN` | `/customer/register`, `/admin/customers` | `CustomerRegisterPage`, `AdminCustomersPage` | `API-0025`, `API-0040` | `MODEL-0002`, `MODEL-0004`, `MODEL-0010`, `MODEL-0011` | `RULE-0009`, `RULE-0011` | `TEST-0001`, `TEST-0003` |
| `FEAT-0011` | `CUSTOMER` | `/customer/setup-password`, `/customer/login` | `CustomerSetupPasswordPage`, `CustomerLoginPage` | `API-0026`..`API-0030` | `MODEL-0002` | `RULE-0009`, `RULE-0010` | `TEST-0001` |
| `FEAT-0012` | `CUSTOMER` | `/customer/book` | `CustomerBookParcelPage` | `API-0033` | `MODEL-0003`, `MODEL-0004` | `RULE-0005`..`RULE-0008` | `TEST-0002` |
| `FEAT-0013` | `CUSTOMER` | `/customer/bookings` | `CustomerDailyRegisterPage` | `API-0035`, `API-0036` | `MODEL-0003` | `RULE-0007` | None |
| `FEAT-0016` | `SUPER_ADMIN`, `OPERATIONS` | `/admin/bookings` | `AdminBookingsPage` | `API-0005`, `API-0007` | `MODEL-0003`, `MODEL-0012` | `RULE-0010` | None |
| `FEAT-0017` | `SUPER_ADMIN`, `PRICING_OFFICER` | `/admin/pricing/*` | `AdminRateChartPage`, `AdminPricingCalculatorPage` | `API-0008`, `API-0009`, `API-0011` | `MODEL-0005`, `MODEL-0012` | `RULE-0001`, `RULE-0002` | None |
| `FEAT-0018` | `ALL_STAFF` | `/admin/*` | `AdminNotificationCenter` | `API-0043`..`API-0046` | `MODEL-0011` | `RULE-0010`, `RULE-0011` | `TEST-0004` |
