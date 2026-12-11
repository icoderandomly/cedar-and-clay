import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AppError } from './AppError.js';

export function signToken(user) {
  if (!env.jwtSecret) {
    throw new AppError('JWT_SECRET environment variable is not configured.', 500);
  }
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

export function verifyToken(token) {
  if (!env.jwtSecret) {
    throw new AppError('JWT_SECRET environment variable is not configured.', 500);
  }
  return jwt.verify(token, env.jwtSecret);
}
