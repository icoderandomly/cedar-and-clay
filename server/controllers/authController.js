import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { signToken } from '../utils/token.js';

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone || '',
    createdAt: user.createdAt
  };
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;

  if (!name || !email || !password) {
    throw new AppError('Name, email, and password are required.', 400);
  }
  if (String(password).length < 6) {
    throw new AppError('Password must be at least 6 characters long.', 400);
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    passwordHash,
    role: 'customer',
    phone: phone ? String(phone).trim() : ''
  });

  const token = signToken(user);
  res.status(201).json({
    token,
    user: sanitizeUser(user)
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    throw new AppError('Email and password are required.', 400);
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = signToken(user);
  res.status(200).json({
    token,
    user: sanitizeUser(user)
  });
});

export const logout = asyncHandler(async (req, res) => {
  res.status(200).json({ message: 'Logged out successfully.' });
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({ user: sanitizeUser(req.user) });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  if (!name || String(name).trim().length < 2) {
    throw new AppError('Name must be at least 2 characters.', 400);
  }

  req.user.name = String(name).trim();
  if (phone !== undefined) {
    req.user.phone = String(phone).trim();
  }
  await req.user.save();

  res.status(200).json({ user: sanitizeUser(req.user) });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    throw new AppError('Current password and new password are required.', 400);
  }
  if (String(newPassword).length < 6) {
    throw new AppError('New password must be at least 6 characters long.', 400);
  }

  const user = await User.findById(req.user._id).select('+passwordHash');
  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw new AppError('Current password is incorrect.', 400);
  }

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save();

  res.status(200).json({ message: 'Password updated successfully.' });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) {
    throw new AppError('Email address is required.', 400);
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail });
  if (!user) {
    throw new AppError('No account found with that email address.', 404);
  }

  const resetCode = crypto.randomBytes(3).toString('hex').toUpperCase();
  user.resetToken = resetCode;
  user.resetTokenExpires = new Date(Date.now() + 15 * 60 * 1000);
  await user.save();

  res.status(200).json({
    message: 'Reset code generated for demo verification.',
    resetCode
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { email, resetCode, newPassword } = req.body;
  if (!email || !resetCode || !newPassword) {
    throw new AppError('Email, reset code, and new password are required.', 400);
  }
  if (String(newPassword).length < 6) {
    throw new AppError('New password must be at least 6 characters long.', 400);
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select('+resetToken +resetTokenExpires');
  if (!user || !user.resetToken || !user.resetTokenExpires) {
    throw new AppError('Invalid or expired reset request.', 400);
  }

  if (user.resetToken !== String(resetCode).trim().toUpperCase() || user.resetTokenExpires < new Date()) {
    throw new AppError('Reset code is invalid or has expired.', 400);
  }

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  user.resetToken = undefined;
  user.resetTokenExpires = undefined;
  await user.save();

  res.status(200).json({ message: 'Password reset successful. You may now log in.' });
});
