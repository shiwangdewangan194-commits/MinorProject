const env = require('./config/env');
const createApp = require('./app');
const { checkDbConnection } = require('./config/db');
const logger = require('./utils/logger');

const app = createApp();

const server = app.listen(env.PORT, async () => {
  logger.info(`TMS Server running on http://localhost:${env.PORT} [Environment: ${env.NODE_ENV}]`);

  // Asynchronously test DB connectivity without blocking server startup
  const dbConnected = await checkDbConnection();
  if (dbConnected) {
    logger.info(`Connected to MySQL database "${env.DB_NAME}" at ${env.DB_HOST}:${env.DB_PORT}`);
  } else {
    logger.warn('--------------------------------------------------------------------------------');
    logger.warn('WARNING: MySQL database is unreachable. Server is operating in DEGRADED mode.');
    logger.warn('The UI and health endpoint (/api/health) are active.');
    logger.warn('To enable full database operations, ensure MySQL is running and run:');
    logger.warn('  npm run migrate');
    logger.warn('--------------------------------------------------------------------------------');
  }
});

// Graceful shutdown handling
function gracefulShutdown(signal) {
  logger.info(`Received ${signal}. Starting graceful shutdown...`);
  server.close(() => {
    logger.info('HTTP server closed cleanly.');
    process.exit(0);
  });

  // Force close if graceful termination hangs
  setTimeout(() => {
    logger.error('Graceful shutdown timed out after 5s. Forcing exit.');
    process.exit(1);
  }, 5000);
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

module.exports = server;
