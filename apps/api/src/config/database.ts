import mongoose from 'mongoose';
import { ENV } from './env.js';

export async function connectDatabase(): Promise<void> {
  try {
    const conn = await mongoose.connect(ENV.MONGODB_URI, {
      serverSelectionTimeoutMS: 4000,
    });
    console.log(`[Bookify MongoDB] Connected successfully to host: ${conn.connection.host} (DB: ${conn.connection.name})`);
  } catch (error) {
    console.warn('[Bookify MongoDB] Could not connect to MongoDB URI:', ENV.MONGODB_URI);
    if (ENV.NODE_ENV === 'production') {
      process.exit(1);
    } else {
      console.warn('[Bookify MongoDB] Continuing in offline/mock mode for local development. Set a valid MONGODB_URI in .env when ready.');
    }
  }
}

