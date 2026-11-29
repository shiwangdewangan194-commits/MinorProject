const crypto = require('crypto');
const logger = require('../utils/logger');

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const reqId = req.id || req.headers['x-request-id'] || crypto.randomBytes(4).toString('hex');
  const status = err.status || err.statusCode || 500;

  // Log error with request id
  logger.error(err.message, {
    requestId: reqId,
    status,
    url: req.originalUrl,
    method: req.method,
    stack: process.env.NODE_ENV !== 'production' ? err.stack : undefined,
  });

  if (err.code === 'ER_ACCESS_DENIED_ERROR') {
    return res.status(503).json({
      error: 'DB_AUTH_FAILED',
      message: 'MySQL Access Denied for user root. Please verify your MySQL password in server/.env.',
    });
  }

  if (err.code === 'ECONNREFUSED') {
    return res.status(503).json({
      error: 'DB_UNAVAILABLE',
      message: 'Cannot connect to MySQL server on port 3306. Please ensure MySQL service is running.',
    });
  }

  if (status === 500) {
    return res.status(500).json({
      error: 'INTERNAL_SERVER_ERROR',
      message: `Something went wrong. Please try again. (ref: ${reqId})`,
    });
  }

  return res.status(status).json({
    error: err.code || 'ERROR',
    message: err.message || 'An error occurred',
    details: err.details,
  });
}

module.exports = errorHandler;
