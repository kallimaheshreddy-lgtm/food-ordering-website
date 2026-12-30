const { config } = require('../config/env');

class AppError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'An unexpected server error occurred.';
  let details = err.details || null;

  // Handle common MySQL & SQLite errors cleanly without exposing SQL internals
  const msg = String(err.message || '');
  if (err.code === 'ER_DUP_ENTRY' || msg.includes('UNIQUE constraint failed')) {
    statusCode = 409;
    message = 'A record with that value already exists.';
  } else if (
    err.code === 'ER_NO_REFERENCED_ROW_2' ||
    err.code === 'ER_ROW_IS_REFERENCED_2' ||
    msg.includes('FOREIGN KEY constraint failed')
  ) {
    statusCode = 409;
    message = 'This action conflicts with related records.';
  } else if (err.code === 'ER_BAD_FIELD_ERROR' || err.code === 'ER_PARSE_ERROR') {
    statusCode = 500;
    message = 'Database query error.';
  } else if (err.code === 'ECONNREFUSED' || err.code === 'PROTOCOL_CONNECTION_LOST') {
    statusCode = 503;
    message = 'Database is currently unavailable. Please ensure MySQL is running.';
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid authentication token.';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Your session has expired. Please sign in again.';
  }

  // Handle malformed JSON body
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON payload.';
  }

  if (statusCode >= 500 && !config.isProduction) {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
  } else if (statusCode >= 500) {
    console.error(`[ERROR ${statusCode}] ${req.method} ${req.originalUrl}: ${err.message}`);
  }

  res.status(statusCode).json({
    success: false,
    message: config.isProduction && statusCode >= 500 && !err.isOperational
      ? 'Internal server error. Please try again later.'
      : message,
    ...(details ? { errors: details } : {}),
    ...(!config.isProduction && statusCode >= 500 ? { stack: err.stack } : {}),
  });
}

module.exports = { AppError, asyncHandler, notFoundHandler, errorHandler };
