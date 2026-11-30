# 11 — Database Schema & Relationships

MongoDB via Mongoose (`mongoose.set('bufferCommands', false)` in `apps/api/src/config/database.ts`). Full model inventory in [`database-models.json`](./database-models.json) (`MODEL-0001` through `MODEL-0012`). ER diagram in [`diagrams/06_database_er.mmd`](./diagrams/06_database_er.mmd).

## Collections & Key Indexes (`VERIFIED_SOURCE`)
1. **`users` (`UserModel`):** Unique `email` (lowercase). `role` enum: `SUPER_ADMIN | OPERATIONS | PRICING_OFFICER | CONTENT_EDITOR`.
2. **`customers` (`CustomerModel`):** Unique `mobile`; sparse unique `customerId` (`BK-CUS-XXXXXX`); partial unique `email` (`$type: 'string', $gt: ''`); sparse `passwordSetupToken`; compound `{ status: 1, createdAt: -1 }`. Hidden fields (`select: false`): `passwordSetupToken`, `passwordSetupExpiresAt`, `activeRefreshJtiHash`.
3. **`bookings` (`BookingModel`):** Unique `bookingId` (`BKF-YYYYMMDD-XXXXXX`); partial unique `{ customerId: 1, dateKey: 1, dailySerial: 1 }`; partial unique `{ customerId: 1, idempotencyKey: 1 }`; `{ customerId: 1, createdAt: -1 }`; `{ createdAt: -1 }`.
4. **`dailycounters` (`DailyCounterModel`):** Compound unique `{ scope: 1, dateKey: 1, ownerKey: 1 }`.
5. **`pricingrules` (`PricingRuleModel`):** `{ serviceCarrier: 1, destinationZone: 1, status: 1 }`, `{ effectiveFrom: 1, effectiveUntil: 1 }`.
6. **`leads` (`LeadModel`) & `websitevisitorleads` (`WebsiteVisitorLeadModel`):** `leadId` unique, `mobile` indexed.
7. **`businessdocuments` (`BusinessDocumentModel`):** `{ isPubliclyVisible: 1, verificationStatus: 1 }`.
8. **`blogposts` (`BlogPostModel`):** Unique `slugEn`, unique `slugHi`, `{ status: 1, publishedAt: -1 }`.
9. **`googlesheetsyncjobs` (`GoogleSheetSyncJobModel`):** `{ entityId: 1, targetTab: 1 }`, `{ status: 1, nextRetryAt: 1 }`.
10. **`notifications` (`NotificationModel`):** `{ recipientRole: 1, isRead: 1, createdAt: -1 }`, `{ recipientId: 1, isRead: 1, createdAt: -1 }`, sparse unique `eventKey`.
11. **`auditlogs` (`AuditLogModel`):** `{ targetEntity: 1, targetId: 1 }`, `{ performedBy: 1 }`, `{ timestamp: -1 }`.

## Data Retention & Deletion Behavior
- No soft-delete (`deletedAt` / `isDeleted`) flags exist on any model.
- No cascade delete hooks exist.
