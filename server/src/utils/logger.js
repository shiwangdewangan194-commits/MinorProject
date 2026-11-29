const winston = require('winston');

// Sensitive key patterns that must NEVER appear in logs
const SENSITIVE_KEY_REGEX = /password|password_hash|token|secret|session|sessionid|cookie|connect\.sid|authorization|auth/i;

function sanitizeObject(obj, depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 5) {
    return obj;
  }

  if (Array.isArray(obj)) {
    return obj.map((item) => sanitizeObject(item, depth + 1));
  }

  const sanitized = {};
  for (const [key, value] of Object.entries(obj)) {
    if (SENSITIVE_KEY_REGEX.test(key)) {
      sanitized[key] = '[REDACTED]';
    } else if (key.toLowerCase() === 'body' && value && typeof value === 'object') {
      // Never log full request bodies raw
      sanitized[key] = '[BODY_REDACTED]';
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeObject(value, depth + 1);
    } else if (typeof value === 'string' && (value.includes('password=') || value.includes('Bearer '))) {
      sanitized[key] = '[REDACTED]';
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

const sanitizeFormat = winston.format((info) => {
  if (info.message && typeof info.message === 'string') {
    // Redact password or token occurrences in message text
    info.message = info.message
      .replace(/(password["':\s=]+)([^"',\s&]+)/gi, '$1[REDACTED]')
      .replace(/(token["':\s=]+)([^"',\s&]+)/gi, '$1[REDACTED]')
      .replace(/(session[_-]?id["':\s=]+)([^"',\s&]+)/gi, '$1[REDACTED]');
  }

  const sanitizedMeta = sanitizeObject({ ...info });
  Object.assign(info, sanitizedMeta);
  return info;
});

const customFormat = winston.format.printf(({ level, message, timestamp, requestId, ...meta }) => {
  const reqStr = requestId ? ` [${requestId}]` : '';
  const filteredMeta = { ...meta };
  delete filteredMeta.level;
  delete filteredMeta.message;
  delete filteredMeta.timestamp;
  delete filteredMeta.requestId;

  const metaStr = Object.keys(filteredMeta).length ? ` ${JSON.stringify(filteredMeta)}` : '';
  return `[${timestamp}] [${level.toUpperCase()}]${reqStr}: ${message}${metaStr}`;
});

const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'test' ? 'error' : 'info',
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    sanitizeFormat(),
    customFormat
  ),
  transports: [
    new winston.transports.Console({
      silent: process.env.NODE_ENV === 'test' && !process.env.DEBUG_TESTS,
    }),
  ],
});

logger.sanitizeObject = sanitizeObject;

module.exports = logger;
