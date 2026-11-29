const express = require('express');
const { requireLogin } = require('../middleware/auth');
const { requireDb } = require('../middleware/dbCheck');
const StatsService = require('../services/statsService');

const router = express.Router();

router.get('/dashboard/stats', requireDb, requireLogin, async (req, res, next) => {
  try {
    const stats = await StatsService.getDashboardStats();
    return res.json(stats);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
