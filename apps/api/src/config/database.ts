import mongoose from 'mongoose';
import { ENV } from './env.js';

export async function connectDatabase(): Promise<void> {
  try {
    const conn = await mongoose.connect(ENV.MONGODB_URI);
    console.log(`[Bookify MongoDB] Connected successfully to host: ${conn.connection.host} (DB: ${conn.connection.name})`);
  } catch (error) {
    console.error('[Bookify MongoDB] Connection failure:', error);
    if (ENV.NODE_ENV === 'production') {
      process.exit(1);
    } else {
      console.warn('[Bookify MongoDB] Running in mock/offline mode for local development.');
    }
  }
}

