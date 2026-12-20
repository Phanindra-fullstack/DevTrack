const User = require('../models/User');
const { ROLES } = require('../utils/constants');
const ApiError = require('../utils/ApiError');
const { parsePagination, buildPaginationMeta, escapeRegex } = require('../utils/pagination');

async function listUsers(query = {}) {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = {};

  if (query.role) {
    filter.role = query.role;
  }

  if (query.isActive !== undefined && query.isActive !== '') {
    filter.isActive = query.isActive === 'true' || query.isActive === true;
  }

  if (query.search) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { jobTitle: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).select('-password').sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  return {
    users,
    pagination: buildPaginationMeta(page, limit, total),
  };
}

async function getUserById(userId, requester) {
  const isSelf = requester._id.toString() === userId;
  const isPrivileged = [ROLES.ADMIN, ROLES.PROJECT_MANAGER].includes(requester.role);

  if (!isSelf && !isPrivileged) {
    throw new ApiError(403, 'You do not have permission to view this user profile');
  }

  const user = await User.findById(userId).select('-password');
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  return user;
}

async function updateUser(userId, payload, requester) {
  const isSelf = requester._id.toString() === userId;
  const isAdmin = requester.role === ROLES.ADMIN;

  if (!isSelf && !isAdmin) {
    throw new ApiError(403, 'You do not have permission to update this user');
  }

  const user = await User.findById(userId).select('-password');
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  // Self can update only basic profile fields
  if (payload.name !== undefined) user.name = payload.name;
  if (payload.jobTitle !== undefined) user.jobTitle = payload.jobTitle;

  // Only Admin can change role or active status
  if (payload.role !== undefined || payload.isActive !== undefined) {
    if (!isAdmin) {
      throw new ApiError(403, 'Only administrators can change user role or account status');
    }

    if (isSelf && payload.isActive === false) {
      throw new ApiError(400, 'Administrators cannot deactivate their own account');
    }

    if (payload.role !== undefined) user.role = payload.role;
    if (payload.isActive !== undefined) user.isActive = payload.isActive;
  }

  await user.save();
  return user;
}

async function deleteOrDeactivateUser(userId, requester) {
  if (requester._id.toString() === userId) {
    throw new ApiError(400, 'You cannot delete or deactivate your own account');
  }

  const user = await User.findById(userId).select('-password');
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  // Soft-deactivate to preserve references in projects, tasks, bugs, comments, and activities
  user.isActive = false;
  await user.save();

  return { user, deactivated: true };
}

module.exports = { listUsers, getUserById, updateUser, deleteOrDeactivateUser };
