const env = require('./config/env');
const createApp = require('./app');
const { pool, checkDbConnection, closeDbConnections } = require('./config/db');
const { reloadFines } = require('./config/fines');
const { terminateOcrWorker } = require('./ai/ocr');
const logger = require('./utils/logger');

const app = createApp();

const server = app.listen(env.PORT, async () => {
  logger.info(`TMS Server running on http://localhost:${env.PORT} [Environment: ${env.NODE_ENV}]`);

  // Asynchronously test DB connectivity without blocking server startup
  const dbConnected = await checkDbConnection();
  if (dbConnected) {
    logger.info(`Connected to MySQL database "${env.DB_NAME}" at ${env.DB_HOST}:${env.DB_PORT}`);
    await reloadFines(pool);
  } else {
    logger.warn('--------------------------------------------------------------------------------');
    logger.warn('WARNING: MySQL database is unreachable. Server is operating in DEGRADED mode.');
    logger.warn('The UI and health endpoint (/api/health) are active.');
    logger.warn('To enable full database operations, ensure MySQL is running and run:');
    logger.warn('  npm run migrate');
    logger.warn('--------------------------------------------------------------------------------');
  }
});

let shuttingDown = false;

// Graceful shutdown handling (closes HTTP server, DB pool, and session store)
function gracefulShutdown(signal) {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;
  logger.info(`Received ${signal}. Starting graceful shutdown...`);

  const forceTimer = setTimeout(() => {
    logger.error('Graceful shutdown timed out after 10s. Forcing exit.');
    process.exit(1);
  }, 10000);
  if (typeof forceTimer.unref === 'function') {
    forceTimer.unref();
  }

  server.close(async (closeErr) => {
    if (closeErr) {
      logger.error(`Error closing HTTP server: ${closeErr.message}`);
    } else {
      logger.info('HTTP server closed cleanly.');
    }

    try {
      await terminateOcrWorker();
      await closeDbConnections(app.locals.sessionStore);
      logger.info('Database pool and session store closed cleanly.');
      clearTimeout(forceTimer);
      process.exit(closeErr ? 1 : 0);
    } catch (dbErr) {
      logger.error(`Error closing database connections: ${dbErr.message}`);
      clearTimeout(forceTimer);
      process.exit(1);
    }
  });
}

process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

module.exports = server;
module.exports.gracefulShutdown = gracefulShutdown;
