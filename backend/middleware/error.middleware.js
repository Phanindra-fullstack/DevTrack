const { env } = require('../config/env');

function errorMiddleware(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = Array.isArray(err.errors) ? err.errors : [];

  // Invalid MongoDB ObjectId (e.g., /api/projects/not-an-id)
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // MongoDB duplicate unique key error (e.g., duplicate email or projectKey)
  if (err.code === 11000) {
    statusCode = 409;
    const fields = Object.keys(err.keyPattern || err.keyValue || {});
    const fieldName = fields[0] || 'field';
    message = `A record with that ${fieldName} already exists`;
    errors = fields.map((field) => ({
      field,
      message: `${field} must be unique`,
    }));
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    errors = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token';
  }

  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token has expired';
  }

  // Hide unexpected internal error details in production
  if (statusCode === 500 && env.isProduction) {
    message = 'Something went wrong on the server';
  }

  const response = {
    success: false,
    message,
  };

  if (errors.length > 0) {
    response.errors = errors;
  }

  if (!env.isProduction && !env.isTest && statusCode === 500) {
    response.stack = err.stack;
  }

  return res.status(statusCode).json(response);
}

module.exports = errorMiddleware;
