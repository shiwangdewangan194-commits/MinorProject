const crypto = require('crypto');
const env = require('../config/env');
const AppError = require('../utils/appError');
const logger = require('../utils/logger');
const db = require('../config/db');

const DB_CONNECTION_ERROR_CODES = new Set([
  'ECONNREFUSED',
  'ETIMEDOUT',
  'PROTOCOL_CONNECTION_LOST',
  'ER_ACCESS_DENIED_ERROR',
]);

const SQL_ERROR_MAP = {
  ER_ACCESS_DENIED_ERROR: {
    status: 503,
    code: 'DB_AUTH_FAILED',
    message: 'Database authentication failed. Please check server configuration.',
  },
  ECONNREFUSED: {
    status: 503,
    code: 'DB_UNAVAILABLE',
    message: 'Database server is unreachable. Please ensure MySQL service is running.',
  },
  ETIMEDOUT: {
    status: 503,
    code: 'DB_UNAVAILABLE',
    message: 'Database request timed out. Please try again shortly.',
  },
  PROTOCOL_CONNECTION_LOST: {
    status: 503,
    code: 'DB_UNAVAILABLE',
    message: 'Database connection was interrupted. Please try again shortly.',
  },
  ER_DUP_ENTRY: {
    status: 409,
    code: 'DUPLICATE_ENTRY',
    message: 'A record with the supplied unique identifier already exists.',
  },
  ER_NO_REFERENCED_ROW_2: {
    status: 400,
    code: 'INVALID_REFERENCE',
    message: 'The referenced record does not exist.',
  },
  ER_NO_REFERENCED_ROW: {
    status: 400,
    code: 'INVALID_REFERENCE',
    message: 'The referenced record does not exist.',
  },
  ER_ROW_IS_REFERENCED_2: {
    status: 409,
    code: 'RECORD_IN_USE',
    message: 'This record cannot be deleted because related records depend on it.',
  },
  ER_ROW_IS_REFERENCED: {
    status: 409,
    code: 'RECORD_IN_USE',
    message: 'This record cannot be deleted because related records depend on it.',
  },
  ER_DATA_TOO_LONG: {
    status: 400,
    code: 'DATA_TOO_LONG',
    message: 'One or more provided values exceed the maximum allowed length.',
  },
};

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const reqId = req.id || req.headers['x-request-id'] || crypto.randomBytes(4).toString('hex');

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'INVALID_JSON',
      message: 'Malformed JSON request payload.',
    });
  }

  // Known SQL / connection driver errors
  const sqlMapped = err?.code && SQL_ERROR_MAP[err.code];
  const isRawSqlDriverError = Boolean(
    err?.sqlState || err?.sqlMessage || (err?.code && String(err.code).startsWith('ER_'))
  );

  // Connection-level failures mean the cached DB health flag is stale.
  // Mark it down so requireDb re-probes on the next request instead of
  // continuing to treat a dead database as healthy.
  if (err?.code && DB_CONNECTION_ERROR_CODES.has(err.code)) {
    db.setDbStatus(false);
  }

  const status = sqlMapped
    ? sqlMapped.status
    : isRawSqlDriverError
      ? 500
      : err?.status || err?.statusCode || 500;

  logger.error(err?.message || 'Unhandled server error', {
    requestId: reqId,
    status,
    code: err?.code,
    url: req.originalUrl,
    method: req.method,
    stack: !env.isProduction ? err?.stack : undefined,
  });

  if (sqlMapped) {
    return res.status(sqlMapped.status).json({
      error: sqlMapped.code,
      message: sqlMapped.message,
    });
  }

  if (status >= 500) {
    return res.status(500).json({
      error: 'INTERNAL_SERVER_ERROR',
      message: `Something went wrong. Please try again. (ref: ${reqId})`,
    });
  }

  if (err instanceof AppError || err?.isOperational || err?.status) {
    return res.status(status).json({
      error: err.code || 'ERROR',
      message: err.message || 'An error occurred',
      ...(err.field ? { field: err.field } : {}),
      ...(err.details !== undefined ? { details: err.details } : {}),
    });
  }

  return res.status(500).json({
    error: 'INTERNAL_SERVER_ERROR',
    message: `Something went wrong. Please try again. (ref: ${reqId})`,
  });
}

module.exports = errorHandler;
