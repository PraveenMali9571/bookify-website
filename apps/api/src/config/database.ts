import mongoose from 'mongoose';
import { ENV } from './env.js';

// Disable buffering so disconnected queries fail fast instead of hanging
mongoose.set('bufferCommands', false);

export async function connectDatabase(): Promise<void> {
  try {
    const conn = await mongoose.connect(ENV.MONGODB_URI, {
      serverSelectionTimeoutMS: 8000,
    });
    console.log(
      `[Bookify MongoDB] Connected successfully to host: ${conn.connection.host} (DB: ${conn.connection.name})`
    );
  } catch (error: any) {
    console.warn(
      '[Bookify MongoDB] Could not connect to configured MongoDB cluster:',
      error?.message || 'Connection failed'
    );
    if (ENV.NODE_ENV === 'production') {
      process.exit(1);
    } else {
      console.warn(
        '[Bookify MongoDB] Database is offline. Customer registration and persistent endpoints will return 503 until MongoDB is reachable.'
      );
    }
  }
}
