const jwt = require('jsonwebtoken');
const { env, assertRequiredEnv } = require('../config/env');
const { AUTH_COOKIE_NAME } = require('./constants');

function signToken(user) {
  assertRequiredEnv(['jwtSecret']);
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function getCookieOptions() {
  return {
    httpOnly: true, // Prevents client-side JS from reading the cookie (XSS defense)
    sameSite: 'lax', // Mitigates CSRF while allowing normal navigation
    secure: env.isProduction, // HTTPS only in production
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  };
}

function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions());
}

function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.isProduction,
  });
}

module.exports = { signToken, setAuthCookie, clearAuthCookie, getCookieOptions };
