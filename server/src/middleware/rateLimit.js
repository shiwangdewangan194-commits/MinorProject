const rateLimit = require('express-rate-limit');

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // Limit each IP to 10 requests per windowMs
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'TOO_MANY_REQUESTS',
    message: 'Too many login attempts from this IP, please try again after 15 minutes.',
  },
  skip: (_req) => {
    return process.env.SKIP_RATE_LIMIT === 'true';
  },
});

module.exports = {
  loginLimiter,
};
