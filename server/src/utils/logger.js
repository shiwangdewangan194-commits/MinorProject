const winston = require('winston');
const env = require('../config/env');

// Sensitive key patterns (snake_case and camelCase) that must NEVER appear in logs
const SENSITIVE_KEY_REGEX =
  /password|passwordhash|password_hash|token|secret|session|sessionid|cookie|connect\.sid|authorization|auth|api_key|apikey|ai_api_key/i;

function sanitizeStringValue(str) {
  let out = String(str);
  const aiKey = env.AI_API_KEY;
  if (aiKey && aiKey.length > 4) {
    out = out.split(aiKey).join('[REDACTED]');
  }
  out = out
    .replace(/(password(?:hash|_hash)?["':\s=]+)([^"',\s&]+)/gi, '$1[REDACTED]')
    .replace(/(token["':\s=]+)([^"',\s&]+)/gi, '$1[REDACTED]')
    .replace(/(session[_-]?id["':\s=]+)([^"',\s&]+)/gi, '$1[REDACTED]')
    .replace(/(api[_-]?key["':\s=]+)([^"',\s&]+)/gi, '$1[REDACTED]')
    .replace(/(Bearer\s+)([^\s"',]+)/gi, '$1[REDACTED]')
    .replace(/(connect\.sid=)([^;\s"',]+)/gi, '$1[REDACTED]')
    .replace(/s%3A[A-Za-z0-9_+/%=-]+(?:\.[A-Za-z0-9_+/%=-]+)?/g, '[REDACTED_SESSION]')
    .replace(/\b[0-9a-f]{32,}\b/gi, '[REDACTED_HEX]');
  return out;
}

function sanitizeObject(obj, depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 5) {
    return typeof obj === 'string' ? sanitizeStringValue(obj) : obj;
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
    } else if (typeof value === 'string') {
      if (value.includes('password=') || value.includes('Bearer ')) {
        sanitized[key] = '[REDACTED]';
      } else {
        sanitized[key] = sanitizeStringValue(value);
      }
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
}

const sanitizeFormat = winston.format((info) => {
  if (info.message && typeof info.message === 'string') {
    info.message = sanitizeStringValue(info.message);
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
  level: env.isTest ? 'error' : 'info',
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    sanitizeFormat(),
    customFormat
  ),
  transports: [
    new winston.transports.Console({
      silent: env.isTest && !env.DEBUG_TESTS,
    }),
  ],
});

logger.sanitizeObject = sanitizeObject;
logger.sanitizeStringValue = sanitizeStringValue;

module.exports = logger;
