const express = require('express');
const authRoutes = require('./auth');
const healthRoutes = require('./health');
const dashboardRoutes = require('./dashboard');
const vehiclesRoutes = require('./vehicles');
const violationsRoutes = require('./violations');
const challansRoutes = require('./challans');
const reportsRoutes = require('./reports');
const officersRoutes = require('./officers');
const finesRoutes = require('./fines');
const auditRoutes = require('./audit');
const notificationsRoutes = require('./notifications');
const adminRoutes = require('./admin');
const aiRoutes = require('./ai');

const router = express.Router();

router.use('/', healthRoutes);
router.use('/auth', authRoutes);
router.use('/', dashboardRoutes);
router.use('/', vehiclesRoutes);
router.use('/', violationsRoutes);
router.use('/', challansRoutes);
router.use('/', reportsRoutes);
router.use('/', officersRoutes);
router.use('/', finesRoutes);
router.use('/', auditRoutes);
router.use('/', notificationsRoutes);
router.use('/', adminRoutes);
router.use('/', aiRoutes);

module.exports = router;
