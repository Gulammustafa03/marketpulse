const bcrypt = require('bcryptjs');
const { User, USER_ROLES } = require('../models');
const ApiError = require('../utils/ApiError');
const { sanitizeUser } = require('./authService');

const SALT_ROUNDS = 10;

async function listUsers({ search = '', role = '', isActive = '', page = 1, limit = 10 }) {
  const numericPage = Math.max(1, Number(page) || 1);
  const numericLimit = Math.min(50, Math.max(1, Number(limit) || 10));
  const skip = (numericPage - 1) * numericLimit;

  const filter = {};
  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { department: regex }];
  }
  if (role && USER_ROLES.includes(role)) {
    filter.role = role;
  }
  if (isActive === 'true' || isActive === 'false') {
    filter.isActive = isActive === 'true';
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(numericLimit),
    User.countDocuments(filter),
  ]);

  return {
    users: users.map(sanitizeUser),
    pagination: {
      total,
      page: numericPage,
      limit: numericLimit,
      totalPages: Math.max(1, Math.ceil(total / numericLimit)),
    },
  };
}

async function getUserById(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }
  return sanitizeUser(user);
}

async function createUser({ name, email, password, role = 'Sales Representative', phone = '', department = '', isActive = true }) {
  if (!name || !email || !password) {
    throw new ApiError(400, 'Name, email, and password are required.');
  }
  if (password.length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters long.');
  }
  if (!USER_ROLES.includes(role)) {
    throw new ApiError(400, `Invalid role. Allowed roles: ${USER_ROLES.join(', ')}`);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const exists = await User.findOne({ email: normalizedEmail });
  if (exists) {
    throw new ApiError(409, 'A user with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    passwordHash,
    role,
    phone: phone.trim(),
    department: department.trim(),
    isActive: Boolean(isActive),
  });

  return sanitizeUser(user);
}

async function updateUser(targetId, payload, actorId) {
  const user = await User.findById(targetId);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const isSelf = targetId.toString() === actorId.toString();

  if (payload.role !== undefined) {
    if (!USER_ROLES.includes(payload.role)) {
      throw new ApiError(400, `Invalid role. Allowed roles: ${USER_ROLES.join(', ')}`);
    }
    if (isSelf && payload.role !== 'Admin') {
      throw new ApiError(400, 'You cannot remove your own Admin role.');
    }
    user.role = payload.role;
  }

  if (payload.isActive !== undefined) {
    if (isSelf && !payload.isActive) {
      throw new ApiError(400, 'You cannot deactivate your own account.');
    }
    user.isActive = Boolean(payload.isActive);
  }

  if (payload.name !== undefined) {
    if (!payload.name.trim()) throw new ApiError(400, 'Name cannot be empty.');
    user.name = payload.name.trim();
  }
  if (payload.phone !== undefined) user.phone = payload.phone.trim();
  if (payload.department !== undefined) user.department = payload.department.trim();

  if (payload.password) {
    if (payload.password.length < 6) {
      throw new ApiError(400, 'Password must be at least 6 characters long.');
    }
    user.passwordHash = await bcrypt.hash(payload.password, SALT_ROUNDS);
  }

  await user.save();
  return sanitizeUser(user);
}

async function deleteUser(targetId, actorId) {
  if (targetId.toString() === actorId.toString()) {
    throw new ApiError(400, 'You cannot delete your own account.');
  }

  const user = await User.findByIdAndDelete(targetId);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  return { message: 'User deleted successfully.' };
}

module.exports = {
  listUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
};
