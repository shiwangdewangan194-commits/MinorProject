const path = require('path');

require('dotenv').config({
  path: path.resolve(__dirname, '../../.env'),
});

const requiredEnvs = [
  'PORT',
  'CLIENT_ORIGIN',
  'SESSION_SECRET',
  'DB_HOST',
  'DB_PORT',
  'DB_USER',
  'DB_NAME',
];

const missing = [];
for (const key of requiredEnvs) {
  if (process.env[key] === undefined || process.env[key] === '') {
    missing.push(key);
  }
}

if (missing.length > 0) {
  console.error(
    `[FATAL] Environment validation failed. Missing required variables: ${missing.join(', ')}`
  );
  process.exit(1);
}

const port = parseInt(process.env.PORT, 10);
if (Number.isNaN(port) || port <= 0 || port > 65535) {
  console.error(`[FATAL] Invalid PORT specified: ${process.env.PORT}`);
  process.exit(1);
}

const dbPort = parseInt(process.env.DB_PORT, 10);
if (Number.isNaN(dbPort) || dbPort <= 0 || dbPort > 65535) {
  console.error(`[FATAL] Invalid DB_PORT specified: ${process.env.DB_PORT}`);
  process.exit(1);
}

if (process.env.SESSION_SECRET.length < 16) {
  console.error('[FATAL] SESSION_SECRET must be at least 16 characters long.');
  process.exit(1);
}

function parseIntBounded(raw, fallback, min = 1) {
  const parsed = parseInt(String(raw ?? ''), 10);
  if (Number.isNaN(parsed) || parsed < min) {
    return Math.max(min, fallback);
  }
  return parsed;
}

const env = {
  PORT: port,
  SESSION_SECRET: process.env.SESSION_SECRET,
  DB_HOST: process.env.DB_HOST,
  DB_PORT: dbPort,
  DB_USER: process.env.DB_USER,
  DB_PASSWORD: process.env.DB_PASSWORD || '',
  DB_NAME: process.env.DB_NAME,
  get DB_SSL() {
    return process.env.DB_SSL === 'true';
  },
  get DB_SSL_REJECT_UNAUTHORIZED() {
    return process.env.DB_SSL_REJECT_UNAUTHORIZED !== 'false';
  },

  get CLIENT_ORIGIN() {
    return process.env.CLIENT_ORIGIN || '';
  },
  get ALLOWED_ORIGINS() {
    return String(process.env.CLIENT_ORIGIN || '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);
  },
  get NODE_ENV() {
    return process.env.NODE_ENV || 'development';
  },
  get isProduction() {
    return (process.env.NODE_ENV || 'development') === 'production';
  },
  get isTest() {
    return (process.env.NODE_ENV || 'development') === 'test';
  },
  get BCRYPT_ROUNDS() {
    return parseIntBounded(process.env.BCRYPT_ROUNDS, 12, 12);
  },
  get LOGIN_RATE_LIMIT() {
    return parseIntBounded(process.env.LOGIN_RATE_LIMIT, 10, 1);
  },
  get SKIP_RATE_LIMIT() {
    return process.env.SKIP_RATE_LIMIT === 'true';
  },
  get AI_PROVIDER() {
    return (process.env.AI_PROVIDER || '').trim().toLowerCase();
  },
  get AI_API_KEY() {
    return (process.env.AI_API_KEY || '').trim();
  },
  get AI_MODEL() {
    return (process.env.AI_MODEL || 'gemini-2.5-flash').trim();
  },
  get AI_MONTHLY_LIMIT() {
    return parseIntBounded(process.env.AI_MONTHLY_LIMIT, 200, 1);
  },
  get AI_PLATE_RATE_LIMIT() {
    return parseIntBounded(process.env.AI_PLATE_RATE_LIMIT, 20, 1);
  },
  get AI_SUGGEST_RATE_LIMIT() {
    return parseIntBounded(process.env.AI_SUGGEST_RATE_LIMIT, 60, 1);
  },
  get AI_SUMMARY_RATE_LIMIT() {
    return parseIntBounded(process.env.AI_SUMMARY_RATE_LIMIT, 30, 1);
  },
  get AI_CHAT_RATE_LIMIT() {
    return parseIntBounded(process.env.AI_CHAT_RATE_LIMIT, 60, 1);
  },
  get DEBUG_TESTS() {
    return process.env.DEBUG_TESTS === 'true';
  },
  get COOKIE_SECURE() {
    if (process.env.COOKIE_SECURE === 'true') return true;
    if (process.env.COOKIE_SECURE === 'false') return false;
    return this.isProduction;
  },
  get COOKIE_SAME_SITE() {
    const val = (process.env.COOKIE_SAME_SITE || '').trim().toLowerCase();
    if (val === 'none' || val === 'strict' || val === 'lax') return val;
    return 'lax';
  },
  SESSION_COOKIE_NAME: 'connect.sid',
  getSessionCookieOptions() {
    return {
      httpOnly: true,
      secure: this.COOKIE_SECURE,
      sameSite: this.COOKIE_SAME_SITE,
      path: '/',
      maxAge: 8 * 60 * 60 * 1000,
    };
  },
  getSessionCookieClearOptions() {
    return {
      httpOnly: true,
      secure: this.COOKIE_SECURE,
      sameSite: this.COOKIE_SAME_SITE,
      path: '/',
    };
  },
};

module.exports = env;
