/**
 * Operational error with HTTP status code.
 * Distinguishes expected errors (validation, auth, not found)
 * from unexpected programmer errors.
 */
class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode    = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }

  static badRequest(message)                    { return new AppError(message, 400); }
  static unauthorized(message = 'Unauthorized') { return new AppError(message, 401); }
  static forbidden(message = 'Forbidden')       { return new AppError(message, 403); }
  static notFound(message = 'Not found')        { return new AppError(message, 404); }
  static conflict(message)                      { return new AppError(message, 409); }
  static internal(message = 'Internal server error') { return new AppError(message, 500); }
}

module.exports = AppError;
