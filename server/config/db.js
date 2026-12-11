import mongoose from 'mongoose';
import { AppError } from '../utils/AppError.js';
import { env } from './env.js';

let cached = globalThis.__cedarClayMongoose;
if (!cached) {
  cached = { conn: null, promise: null };
  globalThis.__cedarClayMongoose = cached;
}

export async function connectDB() {
  if (!env.mongoUri) {
    throw new AppError('Database URI is not configured (MONGO_URI or MONGODB_URI).', 503);
  }
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }
  if (!cached.promise) {
    cached.promise = mongoose
      .connect(env.mongoUri, { bufferCommands: false })
      .then((m) => {
        console.log(`MongoDB connected: ${m.connection.host}`);
        return m;
      })
      .catch((err) => {
        cached.promise = null;
        throw err;
      });
  }
  cached.conn = await cached.promise;
  return cached.conn;
}
