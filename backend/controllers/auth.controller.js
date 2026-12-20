const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { setAuthCookie, clearAuthCookie } = require('../utils/generateToken');
const authService = require('../services/auth.service');

const register = asyncHandler(async (req, res) => {
  const { name, email, password, jobTitle } = req.body;
  const { user, token } = await authService.registerUser({ name, email, password, jobTitle });

  setAuthCookie(res, token);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Account registered successfully',
    data: { user, token },
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const { user, token } = await authService.loginUser({ email, password });

  setAuthCookie(res, token);

  return sendSuccess(res, {
    message: 'Logged in successfully',
    data: { user, token },
  });
});

const logout = asyncHandler(async (req, res) => {
  clearAuthCookie(res);
  return sendSuccess(res, {
    message: 'Logged out successfully',
  });
});

const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    message: 'Current user fetched successfully',
    data: { user: req.user },
  });
});

module.exports = { register, login, logout, getMe };
