import mongoose from 'mongoose';
import { DailyCounterModel } from './counter.model.js';

// In-memory counter store for offline development mode
const memoryCounters = new Map<string, number>();

export class CounterService {
  /**
   * Generates YYYY-MM-DD date key strictly in India Standard Time (Asia/Kolkata)
   */
  getIstDateKey(date: Date = new Date()): string {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  }

  /**
   * Atomically allocates the next daily sequential serial number (1, 2, 3...)
   * scoped strictly per customer and per IST dateKey.
   * Includes backoff retry loop for initial concurrent upsert collision.
   */
  async allocateDailySerial(customerId: string, dateKey: string): Promise<number> {
    const isDbConnected = mongoose.connection.readyState === 1;
    const ownerKey = `CUSTOMER:${customerId}`;

    if (!isDbConnected) {
      const memoryKey = `CUSTOMER_DAILY_REGISTER:${dateKey}:${ownerKey}`;
      const current = memoryCounters.get(memoryKey) || 0;
      const next = current + 1;
      memoryCounters.set(memoryKey, next);
      return next;
    }

    let attempts = 0;
    while (attempts < 3) {
      try {
        const counter = await DailyCounterModel.findOneAndUpdate(
          {
            scope: 'CUSTOMER_DAILY_REGISTER',
            dateKey,
            ownerKey,
          },
          { $inc: { seq: 1 } },
          { new: true, upsert: true, setDefaultsOnInsert: true }
        );
        return counter.seq;
      } catch (err: any) {
        if (err.code === 11000 && attempts < 2) {
          attempts++;
          await new Promise((resolve) => setTimeout(resolve, 25 * attempts));
          continue;
        }
        throw err;
      }
    }

    throw new Error('Failed to allocate sequential daily serial number due to concurrent lock contention.');
  }

  /**
   * Concurrency-safe atomic generation of public Business Customer ID.
   * Format: BK-CUS-000001
   */
  async allocateCustomerId(): Promise<string> {
    const isDbConnected = mongoose.connection.readyState === 1;

    if (!isDbConnected) {
      const current = memoryCounters.get('GLOBAL_CUSTOMER_ID') || 0;
      const next = current + 1;
      memoryCounters.set('GLOBAL_CUSTOMER_ID', next);
      return `BK-CUS-${String(next).padStart(6, '0')}`;
    }

    let attempts = 0;
    while (attempts < 3) {
      try {
        const counter = await DailyCounterModel.findOneAndUpdate(
          {
            scope: 'GLOBAL_CUSTOMER_ID',
            dateKey: 'ALL_TIME',
            ownerKey: 'GLOBAL',
          },
          { $inc: { seq: 1 } },
          { new: true, upsert: true, setDefaultsOnInsert: true }
        );
        return `BK-CUS-${String(counter.seq).padStart(6, '0')}`;
      } catch (err: any) {
        if (err.code === 11000 && attempts < 2) {
          attempts++;
          await new Promise((resolve) => setTimeout(resolve, 25 * attempts));
          continue;
        }
        throw err;
      }
    }

    throw new Error('Failed to allocate unique Customer ID.');
  }

  /**
   * Concurrency-safe atomic allocation of per-normalized-first-name sequence (1, 2, 3...)
   * Used to assign unsuffixed code to first customer (seq=1) and permanent suffixes to duplicates.
   */
  async allocateNameSequence(normalizedFirstName: string): Promise<number> {
    const isDbConnected =
      mongoose.connection.readyState === 1 && Boolean(mongoose.connection.db);
    const ownerKey = `NAME:${normalizedFirstName}`;

    if (!isDbConnected) {
      const memoryKey = `CUSTOMER_NAME_SEQUENCE:ALL_TIME:${ownerKey}`;
      const current = memoryCounters.get(memoryKey) || 0;
      const next = current + 1;
      memoryCounters.set(memoryKey, next);
      return next;
    }

    let attempts = 0;
    while (attempts < 3) {
      try {
        const counter = await DailyCounterModel.findOneAndUpdate(
          {
            scope: 'CUSTOMER_NAME_SEQUENCE',
            dateKey: 'ALL_TIME',
            ownerKey,
          },
          { $inc: { seq: 1 } },
          { new: true, upsert: true, setDefaultsOnInsert: true }
        );
        return counter.seq;
      } catch (err: any) {
        if (err.code === 11000 && attempts < 2) {
          attempts++;
          await new Promise((resolve) => setTimeout(resolve, 25 * attempts));
          continue;
        }
        throw err;
      }
    }

    throw new Error('Failed to allocate customer name sequence due to concurrent lock contention.');
  }
}

export const counterService = new CounterService();
