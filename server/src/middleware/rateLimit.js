const rateLimit = require('express-rate-limit');
const env = require('../config/env');

function sendRateLimitResponse(payload) {
  return (req, res, _next, options) => {
    const resetMs = req.rateLimit?.resetTime
      ? Math.max(1000, req.rateLimit.resetTime.getTime() - Date.now())
      : options.windowMs;
    res.setHeader('Retry-After', String(Math.ceil(resetMs / 1000)));
    return res.status(options.statusCode || 429).json(payload);
  };
}

function buildAuthKey(prefix) {
  return (req) => {
    const rawUsername = req.body?.username || req.session?.user?.username || 'anonymous';
    const cleanUser = String(rawUsername).trim().toLowerCase().slice(0, 50) || 'anonymous';
    return `${prefix}:${cleanUser}:${req.ip}`;
  };
}

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: () => env.LOGIN_RATE_LIMIT,
  keyGenerator: buildAuthKey('login'),
  standardHeaders: true,
  legacyHeaders: true,
  handler: sendRateLimitResponse({
    error: 'TOO_MANY_REQUESTS',
    message: 'Too many login attempts for this account and IP, please try again after 15 minutes.',
  }),
  skip: () => env.SKIP_RATE_LIMIT,
});

const changePasswordLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: () => env.LOGIN_RATE_LIMIT,
  keyGenerator: buildAuthKey('changepw'),
  standardHeaders: true,
  legacyHeaders: true,
  handler: sendRateLimitResponse({
    error: 'TOO_MANY_REQUESTS',
    message: 'Too many password change attempts, please try again after 15 minutes.',
  }),
  skip: () => env.SKIP_RATE_LIMIT,
});

const plateReadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: () => env.AI_PLATE_RATE_LIMIT,
  keyGenerator: (req) => `plate:${req.session?.user?.id || req.ip}`,
  standardHeaders: true,
  legacyHeaders: true,
  handler: sendRateLimitResponse({
    error: 'AI_RATE_LIMITED',
    message: 'Too many plate scan requests. Please try again later or enter the plate manually.',
  }),
  skip: () => env.SKIP_RATE_LIMIT,
});

const suggestLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: () => env.AI_SUGGEST_RATE_LIMIT,
  keyGenerator: (req) => `suggest:${req.session?.user?.id || req.ip}`,
  standardHeaders: true,
  legacyHeaders: true,
  handler: sendRateLimitResponse({
    error: 'AI_RATE_LIMITED',
    message:
      'Too many AI suggestion requests. Please try again later or select a violation manually.',
  }),
  skip: () => env.SKIP_RATE_LIMIT,
});

const summaryLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: () => env.AI_SUMMARY_RATE_LIMIT,
  keyGenerator: (req) => `summary:${req.session?.user?.id || req.ip}`,
  standardHeaders: true,
  legacyHeaders: true,
  handler: sendRateLimitResponse({
    error: 'AI_RATE_LIMITED',
    message: 'Too many AI summary requests. Please try again later.',
  }),
  skip: () => env.SKIP_RATE_LIMIT,
});

const chatLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: () => env.AI_CHAT_RATE_LIMIT,
  keyGenerator: (req) => `chat:${req.session?.user?.id || req.ip}`,
  standardHeaders: true,
  legacyHeaders: true,
  handler: sendRateLimitResponse({
    error: 'AI_RATE_LIMITED',
    message: 'Too many AI Assistant messages. Please wait a moment and try again.',
  }),
  skip: () => env.SKIP_RATE_LIMIT,
});

module.exports = {
  loginLimiter,
  changePasswordLimiter,
  plateReadLimiter,
  suggestLimiter,
  summaryLimiter,
  chatLimiter,
};
