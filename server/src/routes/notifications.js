const express = require('express');
const { requireLogin } = require('../middleware/auth');
const { requireDb } = require('../middleware/dbCheck');
const StatsService = require('../services/statsService');

const router = express.Router();

/**
 * GET /api/notifications
 * Returns quick alert counts: overdue unpaid challans (>30 days) and today's violations
 */
router.get('/notifications', requireDb, requireLogin, async (req, res, next) => {
  try {
    const counts = await StatsService.getNotificationCounts();
    return res.json(counts);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
