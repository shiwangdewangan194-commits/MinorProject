const db = require('../config/db');

async function requireDb(req, res, next) {
  if (db.getDbStatus()) {
    return next();
  }

  // Try once to re-check connection in case DB came online
  const isHealthy = await db.checkDbConnection();
  if (isHealthy) {
    return next();
  }

  return res.status(503).json({
    error: 'DB_UNAVAILABLE',
    message: 'Database is not connected. Check server/.env and run npm run migrate.',
  });
}

module.exports = {
  requireDb,
};
