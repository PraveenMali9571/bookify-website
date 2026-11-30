import mongoose from 'mongoose';
import { CustomerModel } from '../modules/customers/customer.model.js';
import { DailyCounterModel } from '../modules/counters/counter.model.js';
import {
  buildCustomerCode,
  buildCustomerLoginId,
  extractNumericCustomerSeq,
  normalizeCustomerFirstName,
} from '../shared/utils/identity.util.js';

export interface MigrationOptions {
  dryRun?: boolean;
  batchSize?: number;
}

export interface MigrationItemReport {
  id: string;
  fullName: string;
  status: string;
  action: 'SKIPPED_COMPLETE' | 'WOULD_MIGRATE' | 'MIGRATED' | 'CONFLICT';
  customerId?: string;
  customerCode?: string;
  loginId?: string;
  reason?: string;
}

export interface MigrationReport {
  dryRun: boolean;
  totalScanned: number;
  alreadyComplete: number;
  migrated: number;
  conflicts: number;
  countersSynced: number;
  items: MigrationItemReport[];
}

/**
 * Deterministic, resumable, idempotent migration for legacy customer records.
 *
 * Ordering: { createdAt: 1, _id: 1 } so the earliest customer with a given
 * normalized first name receives the unsuffixed customerCode (e.g. CHETAN).
 * Existing customerId, customerCode, and loginId values are never overwritten.
 */
export async function runCustomerIdentityMigration(
  options: MigrationOptions = {}
): Promise<MigrationReport> {
  const dryRun = Boolean(options.dryRun);
  const batchSize = Math.max(1, options.batchSize || 100);

  const report: MigrationReport = {
    dryRun,
    totalScanned: 0,
    alreadyComplete: 0,
    migrated: 0,
    conflicts: 0,
    countersSynced: 0,
    items: [],
  };

  const usedCustomerCodes = new Set<string>();
  const usedLoginIds = new Set<string>();
  const usedCustomerIds = new Set<string>();
  const nameSeqByFirstName = new Map<string, number>();
  let maxCustomerIdSeq = 0;

  // Pre-seed from existing counters
  const existingGlobalCounter = await DailyCounterModel.findOne({
    scope: 'GLOBAL_CUSTOMER_ID',
    dateKey: 'ALL_TIME',
    ownerKey: 'SYSTEM',
  });
  if (existingGlobalCounter?.seq) {
    maxCustomerIdSeq = existingGlobalCounter.seq;
  }

  const existingNameCounters = await DailyCounterModel.find({
    scope: 'CUSTOMER_NAME_SEQUENCE',
    dateKey: 'ALL_TIME',
  });
  for (const counter of existingNameCounters) {
    if (counter.ownerKey.startsWith('NAME:')) {
      const name = counter.ownerKey.slice(5);
      nameSeqByFirstName.set(name, Math.max(nameSeqByFirstName.get(name) || 0, counter.seq || 0));
    }
  }

  // First pass: collect already-assigned immutable identities
  const existingAssigned = await CustomerModel.find(
    {},
    { customerId: 1, customerCode: 1, loginId: 1, normalizedFirstName: 1 }
  ).lean();

  for (const doc of existingAssigned) {
    if (doc.customerId) {
      usedCustomerIds.add(doc.customerId);
      const seqNum = parseInt(extractNumericCustomerSeq(doc.customerId), 10) || 0;
      if (seqNum > maxCustomerIdSeq) {
        maxCustomerIdSeq = seqNum;
      }
    }
    if (doc.customerCode) {
      usedCustomerCodes.add(doc.customerCode.toUpperCase());
      if (doc.normalizedFirstName) {
        const current = nameSeqByFirstName.get(doc.normalizedFirstName) || 0;
        if (current === 0) {
          nameSeqByFirstName.set(doc.normalizedFirstName, 1);
        }
      }
    }
    if (doc.loginId) {
      usedLoginIds.add(doc.loginId.toUpperCase());
    }
  }

  // Second pass: deterministic chronological scan
  const cursor = CustomerModel.find({})
    .sort({ createdAt: 1, _id: 1 })
    .batchSize(batchSize)
    .cursor();

  for await (const customer of cursor) {
    report.totalScanned++;

    const hasCustomerId = Boolean(customer.customerId);
    const hasCustomerCode = Boolean(customer.customerCode);
    const hasLoginId = Boolean(customer.loginId);
    const hasNormalizedFirst = Boolean(customer.normalizedFirstName);

    if (hasCustomerId && hasCustomerCode && hasLoginId && hasNormalizedFirst) {
      report.alreadyComplete++;
      report.items.push({
        id: customer._id.toString(),
        fullName: customer.fullName,
        status: customer.status,
        action: 'SKIPPED_COMPLETE',
        customerId: customer.customerId,
        customerCode: customer.customerCode,
        loginId: customer.loginId,
      });
      continue;
    }

    let nextCustomerId = customer.customerId;
    if (!nextCustomerId) {
      do {
        maxCustomerIdSeq++;
        nextCustomerId = `BK-CUS-${String(maxCustomerIdSeq).padStart(6, '0')}`;
      } while (usedCustomerIds.has(nextCustomerId));
      usedCustomerIds.add(nextCustomerId);
    }

    let normalizedFirst = customer.normalizedFirstName || '';
    let fallbackNote = '';
    if (!normalizedFirst) {
      try {
        normalizedFirst = normalizeCustomerFirstName(customer.fullName);
      } catch {
        normalizedFirst = 'CUS';
        fallbackNote = 'Empty normalized first name; used fallback prefix CUS.';
      }
    }

    let nextCustomerCode = customer.customerCode?.toUpperCase();
    if (!nextCustomerCode) {
      let seq = nameSeqByFirstName.get(normalizedFirst) || 0;
      let candidate = '';
      do {
        seq++;
        candidate = buildCustomerCode(normalizedFirst, seq);
      } while (usedCustomerCodes.has(candidate));
      nameSeqByFirstName.set(normalizedFirst, seq);
      nextCustomerCode = candidate;
      usedCustomerCodes.add(nextCustomerCode);
    }

    const nextLoginId =
      customer.loginId?.toUpperCase() || buildCustomerLoginId(nextCustomerCode, nextCustomerId);

    if (!customer.loginId && usedLoginIds.has(nextLoginId)) {
      report.conflicts++;
      report.items.push({
        id: customer._id.toString(),
        fullName: customer.fullName,
        status: customer.status,
        action: 'CONFLICT',
        customerId: nextCustomerId,
        customerCode: nextCustomerCode,
        loginId: nextLoginId,
        reason: `Login ID ${nextLoginId} already in use.`,
      });
      continue;
    }
    usedLoginIds.add(nextLoginId);

    if (!dryRun) {
      customer.customerId = nextCustomerId;
      customer.customerCode = nextCustomerCode;
      customer.normalizedFirstName = normalizedFirst;
      customer.loginId = nextLoginId;
      customer.identityVersion = customer.identityVersion || 1;
      await customer.save();
    }

    report.migrated++;
    report.items.push({
      id: customer._id.toString(),
      fullName: customer.fullName,
      status: customer.status,
      action: dryRun ? 'WOULD_MIGRATE' : 'MIGRATED',
      customerId: nextCustomerId,
      customerCode: nextCustomerCode,
      loginId: nextLoginId,
      reason: fallbackNote || undefined,
    });
  }

  // Synchronize counters so future live registrations continue monotonically
  if (!dryRun) {
    await DailyCounterModel.findOneAndUpdate(
      { scope: 'GLOBAL_CUSTOMER_ID', dateKey: 'ALL_TIME', ownerKey: 'SYSTEM' },
      { $max: { seq: maxCustomerIdSeq } },
      { upsert: true, setDefaultsOnInsert: true }
    );
    report.countersSynced++;

    for (const [firstName, seq] of nameSeqByFirstName.entries()) {
      await DailyCounterModel.findOneAndUpdate(
        { scope: 'CUSTOMER_NAME_SEQUENCE', dateKey: 'ALL_TIME', ownerKey: `NAME:${firstName}` },
        { $max: { seq } },
        { upsert: true, setDefaultsOnInsert: true }
      );
      report.countersSynced++;
    }
  }

  return report;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const batchArg = args.find((a) => a.startsWith('--batch-size='));
  const uriArg = args.find((a) => a.startsWith('--mongo-uri='));

  const batchSize = batchArg ? parseInt(batchArg.split('=')[1], 10) : 100;
  const mongoUri = uriArg ? uriArg.split('=')[1] : process.env.MONGODB_URI;

  if (!mongoUri) {
    console.error('Error: MONGODB_URI environment variable or --mongo-uri=<uri> is required.');
    process.exit(1);
  }

  await mongoose.connect(mongoUri);
  try {
    const report = await runCustomerIdentityMigration({ dryRun, batchSize });
    console.log(JSON.stringify(report, null, 2));
  } finally {
    await mongoose.disconnect();
  }
}

const isDirectRun =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  process.argv[1].endsWith('migrate-customer-identities.ts');

if (isDirectRun) {
  main().catch((err) => {
    console.error('Migration failed:', err);
    process.exit(1);
  });
}
