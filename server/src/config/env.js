
const path = require('path');

require('dotenv').config({
  path: path.resolve(__dirname, '../../.env')
});

const requiredEnvs = [
  'PORT',
  'CLIENT_ORIGIN',
  'SESSION_SECRET',
  'DB_HOST',
  'DB_PORT',
  'DB_USER',
  'DB_NAME'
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

if (isNaN(port) || port <= 0 || port > 65535) {
  console.error(`[FATAL] Invalid PORT specified: ${process.env.PORT}`);
  process.exit(1);
}

const dbPort = parseInt(process.env.DB_PORT, 10);

if (isNaN(dbPort) || dbPort <= 0 || dbPort > 65535) {
  console.error(`[FATAL] Invalid DB_PORT specified: ${process.env.DB_PORT}`);
  process.exit(1);
}

if (process.env.SESSION_SECRET.length < 16) {
  console.error(
    '[FATAL] SESSION_SECRET must be at least 16 characters long.'
  );
  process.exit(1);
}

const env = {
  PORT: port,
  CLIENT_ORIGIN: process.env.CLIENT_ORIGIN,
  SESSION_SECRET: process.env.SESSION_SECRET,
  DB_HOST: process.env.DB_HOST,
  DB_PORT: dbPort,
  DB_USER: process.env.DB_USER,
  DB_PASSWORD: process.env.DB_PASSWORD || '',
  DB_NAME: process.env.DB_NAME,
  NODE_ENV: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test'
};

module.exports = env;
