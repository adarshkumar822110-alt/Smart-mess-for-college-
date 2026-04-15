const logger = require('../utils/logger');

/**
 * Central error handler. Must be registered LAST with app.use().
 *
 * Handles:
 *  - AppError (operational, known HTTP status)
 *  - Mongoose ValidationError / CastError / duplicate key
 *  - JWT errors (caught upstream in auth middleware)
 *  - Unexpected programmer errors (logged, 500 returned)
 */
function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  // Mongoose cast error (e.g. invalid ObjectId)
  if (err.name === 'CastError') {
    return res.status(400).json({
      status: 'error',
      message: `Invalid ${err.path}: ${err.value}`,
      requestId: req.id,
    });
  }

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({
      status: 'error',
      message: messages.join('. '),
      requestId: req.id,
    });
  }

  // MongoDB duplicate key
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    const value = err.keyValue ? err.keyValue[field] : '';
    return res.status(409).json({
      status: 'error',
      message: `Duplicate value for ${field}: "${value}"`,
      requestId: req.id,
    });
  }

  // Operational errors (AppError)
  if (err.isOperational) {
    return res.status(err.statusCode).json({
      status: 'error',
      message: err.message,
      requestId: req.id,
    });
  }

  // Unknown / programmer errors — log fully, expose nothing sensitive
  logger.error('Unhandled error', {
    requestId: req.id,
    message: err.message,
    stack: err.stack,
    url: req.originalUrl,
    method: req.method,
  });

  const statusCode = typeof err.statusCode === 'number' && err.statusCode >= 400 ? err.statusCode : 500;
  const message = process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message;

  res.status(statusCode).json({ status: 'error', message, requestId: req.id });
}

module.exports = errorHandler;
