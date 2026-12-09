const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { User } = require('../models');
const ApiError = require('../utils/ApiError');

const SALT_ROUNDS = 10;

function sanitizeUser(userDoc) {
  return {
    _id: userDoc._id,
    name: userDoc.name,
    email: userDoc.email,
    role: userDoc.role,
    phone: userDoc.phone || '',
    department: userDoc.department || '',
    isActive: userDoc.isActive,
    lastLoginAt: userDoc.lastLoginAt,
    createdAt: userDoc.createdAt,
    updatedAt: userDoc.updatedAt,
  };
}

function signToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      email: user.email,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function validatePasswordStrength(password) {
  if (!password || typeof password !== 'string' || password.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters long.');
  }
}

async function registerUser({ name, email, password, phone = '', department = '' }) {
  if (!name || !email || !password) {
    throw new ApiError(400, 'Name, email, and password are required.');
  }
  validatePasswordStrength(password);

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  // Bootstrap the very first user as Admin; subsequent self-registrations default to Sales Representative.
  const userCount = await User.countDocuments();
  const assignedRole = userCount === 0 ? 'Admin' : 'Sales Representative';

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    role: assignedRole,
    phone: phone.trim(),
    department: department.trim(),
    lastLoginAt: new Date(),
  });

  const token = signToken(user);
  return {
    token,
    user: sanitizeUser(user),
  };
}

async function loginUser({ email, password }) {
  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required.');
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'This account is inactive. Please contact an administrator.');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signToken(user);
  return {
    token,
    user: sanitizeUser(user),
  };
}

async function getCurrentUser(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }
  return sanitizeUser(user);
}

async function updateProfile(userId, { name, phone, department }) {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (name !== undefined) {
    if (!name.trim()) throw new ApiError(400, 'Name cannot be empty.');
    user.name = name.trim();
  }
  if (phone !== undefined) user.phone = phone.trim();
  if (department !== undefined) user.department = department.trim();

  await user.save();
  return sanitizeUser(user);
}

async function changePassword(userId, { currentPassword, newPassword }) {
  if (!currentPassword || !newPassword) {
    throw new ApiError(400, 'Both current password and new password are required.');
  }
  validatePasswordStrength(newPassword);

  if (currentPassword === newPassword) {
    throw new ApiError(400, 'New password must be different from your current password.');
  }

  const user = await User.findById(userId).select('+passwordHash');
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!isMatch) {
    throw new ApiError(401, 'Current password is incorrect.');
  }

  user.passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await user.save();

  return { message: 'Password updated successfully.' };
}

module.exports = {
  sanitizeUser,
  registerUser,
  loginUser,
  getCurrentUser,
  updateProfile,
  changePassword,
};
