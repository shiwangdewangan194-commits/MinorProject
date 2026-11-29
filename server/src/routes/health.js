const express = require('express');
const db = require('../config/db');

const router = express.Router();

router.get('/health', async (req, res) => {
  const dbUp = await db.checkDbConnection();

  const response = {
    status: dbUp ? 'ok' : 'degraded',
    db: dbUp ? 'connected' : 'down',
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    demoLoginsAvailable: process.env.NODE_ENV !== 'production',
  };

  if (!dbUp) {
    response.degraded = {
      reason: 'DATABASE_OFFLINE',
      guidance: 'Database is not connected. Check server/.env credentials and run npm run migrate.',
    };
  }

  return res.json(response);
});

module.exports = router;
