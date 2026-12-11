import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isVercel = Boolean(process.env.VERCEL);

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  isVercel,
  mongoUri:
    process.env.MONGO_URI ||
    process.env.MONGODB_URI ||
    (!isVercel && nodeEnv !== 'production' ? 'mongodb://127.0.0.1:27017/cedar_and_clay' : ''),
  jwtSecret:
    process.env.JWT_SECRET ||
    (!isVercel && nodeEnv !== 'production' ? 'cedar_clay_local_dev_secret_change_in_prod' : ''),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173'
};
