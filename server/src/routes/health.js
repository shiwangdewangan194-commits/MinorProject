const express = require('express');
const db = require('../config/db');
const env = require('../config/env');

const router = express.Router();

router.get('/health', async (_req, res) => {
  const dbUp = await db.checkDbConnection();

  const response = {
    status: dbUp ? 'ok' : 'degraded',
    db: dbUp ? 'connected' : 'down',
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    demoLoginsAvailable: !env.isProduction,
  };

  if (!dbUp) {
    response.degraded = {
      reason: 'DATABASE_OFFLINE',
      guidance: 'Database is not connected. Check server configuration and run migrations.',
    };
  }

  return res.json(response);
});

module.exports = router;
