const User = require('../models/User');
const { ROLES } = require('../utils/constants');
const ApiError = require('../utils/ApiError');
const { signToken } = require('../utils/generateToken');

async function registerUser({ name, email, password, jobTitle }) {
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  // Security: Public registration ALWAYS assigns Developer role (prevents privilege escalation)
  const user = await User.create({
    name,
    email,
    password,
    jobTitle: jobTitle || 'Developer',
    role: ROLES.DEVELOPER,
  });

  const token = signToken(user);
  return { user: user.toJSON(), token };
}

async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Contact an administrator.');
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const token = signToken(user);
  return { user: user.toJSON(), token };
}

module.exports = { registerUser, loginUser };
