const express = require('express');
const { body, query, param } = require('express-validator');
const { requireLogin, requireRole } = require('../middleware/auth');
const { requireDb } = require('../middleware/dbCheck');
const { verifyCsrf } = require('../middleware/csrf');
const { handleValidationErrors, rejectUnknownFields } = require('../middleware/validate');
const VehicleService = require('../services/vehicleService');
const logger = require('../utils/logger');

const router = express.Router();

const allowedVehicleTypes = ['Car', 'Bike', 'Truck', 'Bus', 'Auto'];

const vehicleValidationRules = [
  body('plate_no').trim().notEmpty().withMessage('Plate number is required').isLength({ max: 20 }),
  body('owner_name').trim().notEmpty().withMessage('Owner name is required').isLength({ max: 100 }),
  body('owner_phone').trim().notEmpty().withMessage('Owner phone is required'),
  body('owner_cnic').optional({ nullable: true }).trim().isLength({ max: 20 }),
  body('vehicle_type').isIn(allowedVehicleTypes).withMessage(`Vehicle type must be one of: ${allowedVehicleTypes.join(', ')}`),
  body('vehicle_model').optional({ nullable: true }).trim().isLength({ max: 60 }),
  body('vehicle_color').optional({ nullable: true }).trim().isLength({ max: 30 }),
];

const vehicleFields = ['plate_no', 'owner_name', 'owner_phone', 'owner_cnic', 'vehicle_type', 'vehicle_model', 'vehicle_color'];

/**
 * GET /api/vehicles
 */
router.get(
  '/vehicles',
  requireDb,
  requireLogin,
  [
    query('q').optional().isString().trim(),
    query('page').optional().isInt({ min: 1 }),
    query('pageSize').optional().isInt({ min: 1, max: 100 }),
    query('includeArchived').optional(),
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const includeArchived =
        (req.query.includeArchived === 'true' || req.query.includeArchived === true) &&
        req.session.user.role === 'admin';

      const result = await VehicleService.listVehicles({
        q: req.query.q || '',
        page: req.query.page || 1,
        pageSize: req.query.pageSize || 20,
        includeArchived,
      });
      return res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/vehicles/:id/history
 */
router.get(
  '/vehicles/:id/history',
  requireDb,
  requireLogin,
  [param('id').isInt({ min: 1 }).withMessage('Invalid vehicle ID')],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const history = await VehicleService.getVehicleHistory(req.params.id);
      return res.json(history);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * GET /api/vehicles/:id
 */
router.get(
  '/vehicles/:id',
  requireDb,
  requireLogin,
  [param('id').isInt({ min: 1 }).withMessage('Invalid vehicle ID')],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const vehicle = await VehicleService.getVehicleById(req.params.id);
      if (!vehicle) {
        return res.status(404).json({
          error: 'NOT_FOUND',
          message: 'Vehicle not found',
        });
      }
      return res.json(vehicle);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/vehicles
 */
router.post(
  '/vehicles',
  requireDb,
  requireLogin,
  verifyCsrf,
  rejectUnknownFields(vehicleFields),
  vehicleValidationRules,
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const created = await VehicleService.createVehicle(req.body, req.session.user);
      logger.info(`Vehicle registered: ${created.plate_no} by ${req.session.user.username}`, { requestId: req.id });
      return res.status(201).json(created);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * PUT /api/vehicles/:id
 */
router.put(
  '/vehicles/:id',
  requireDb,
  requireLogin,
  verifyCsrf,
  [param('id').isInt({ min: 1 }).withMessage('Invalid vehicle ID')],
  rejectUnknownFields(vehicleFields),
  vehicleValidationRules,
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const updated = await VehicleService.updateVehicle(req.params.id, req.body, req.session.user);
      logger.info(`Vehicle updated ID ${req.params.id} (${updated.plate_no}) by ${req.session.user.username}`, { requestId: req.id });
      return res.json(updated);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/vehicles/:id/archive
 */
router.post(
  '/vehicles/:id/archive',
  requireDb,
  requireLogin,
  verifyCsrf,
  [param('id').isInt({ min: 1 }).withMessage('Invalid vehicle ID')],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const archived = await VehicleService.archiveVehicle(req.params.id, req.session.user);
      logger.info(`Vehicle archived ID ${req.params.id} by ${req.session.user.username}`, { requestId: req.id });
      return res.json({ success: true, vehicle: archived, message: `Vehicle ${archived.plate_no} archived successfully.` });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/vehicles/:id/restore
 * Admin only
 */
router.post(
  '/vehicles/:id/restore',
  requireDb,
  requireLogin,
  requireRole('admin'),
  verifyCsrf,
  [param('id').isInt({ min: 1 }).withMessage('Invalid vehicle ID')],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const restored = await VehicleService.restoreVehicle(req.params.id, req.session.user);
      logger.info(`Vehicle restored ID ${req.params.id} by admin ${req.session.user.username}`, { requestId: req.id });
      return res.json({ success: true, vehicle: restored, message: `Vehicle ${restored.plate_no} restored to active status.` });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * DELETE /api/vehicles/:id
 */
router.delete(
  '/vehicles/:id',
  requireDb,
  requireLogin,
  verifyCsrf,
  [param('id').isInt({ min: 1 }).withMessage('Invalid vehicle ID')],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const result = await VehicleService.deleteVehicle(req.params.id, req.session.user);
      logger.info(`Vehicle deleted ID ${req.params.id} by ${req.session.user.username}`, { requestId: req.id });
      return res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

module.exports = router;
