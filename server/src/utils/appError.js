/**
 * Structured application error carrying HTTP status, machine-readable code,
 * optional field name, and optional validation/context details.
 */
class AppError extends Error {
  constructor(
    message,
    { status = 500, code = 'ERROR', field = undefined, details = undefined } = {}
  ) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.field = field;
    this.details = details;
    this.isOperational = true;
    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }

  static badRequest(message, code = 'VALIDATION_ERROR', field = undefined, details = undefined) {
    return new AppError(message, { status: 400, code, field, details });
  }

  static unauthorized(message = 'Authentication required', code = 'UNAUTHENTICATED') {
    return new AppError(message, { status: 401, code });
  }

  static forbidden(message = 'Forbidden', code = 'FORBIDDEN') {
    return new AppError(message, { status: 403, code });
  }

  static notFound(message = 'Resource not found', code = 'NOT_FOUND') {
    return new AppError(message, { status: 404, code });
  }

  static conflict(message, code = 'CONFLICT', details = undefined) {
    return new AppError(message, { status: 409, code, details });
  }

  static payloadTooLarge(message, code = 'PAYLOAD_TOO_LARGE') {
    return new AppError(message, { status: 413, code });
  }

  static unprocessable(message, code = 'UNPROCESSABLE_ENTITY') {
    return new AppError(message, { status: 422, code });
  }

  static tooManyRequests(message, code = 'TOO_MANY_REQUESTS') {
    return new AppError(message, { status: 429, code });
  }

  static serviceUnavailable(message, code = 'SERVICE_UNAVAILABLE') {
    return new AppError(message, { status: 503, code });
  }
}

module.exports = AppError;
