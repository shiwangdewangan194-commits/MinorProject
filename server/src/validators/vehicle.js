const { body, query } = require('express-validator');
const { paginationQueryRules } = require('./common');

const ALLOWED_VEHICLE_TYPES = ['Car', 'Bike', 'Truck', 'Bus', 'Auto'];
const ALLOWED_VEHICLE_FIELDS = [
  'plate_no',
  'owner_name',
  'owner_phone',
  'owner_cnic',
  'vehicle_type',
  'vehicle_model',
  'vehicle_color',
];

const listVehiclesQueryRules = [
  query('q').optional().isString().trim(),
  ...paginationQueryRules,
  query('includeArchived').optional(),
];

const vehicleBodyValidationRules = [
  body('plate_no').trim().notEmpty().withMessage('Plate number is required').isLength({ max: 20 }),
  body('owner_name').trim().notEmpty().withMessage('Owner name is required').isLength({ max: 100 }),
  body('owner_phone').trim().notEmpty().withMessage('Owner phone is required'),
  body('owner_cnic').optional({ nullable: true }).trim().isLength({ max: 20 }),
  body('vehicle_type')
    .isIn(ALLOWED_VEHICLE_TYPES)
    .withMessage(`Vehicle type must be one of: ${ALLOWED_VEHICLE_TYPES.join(', ')}`),
  body('vehicle_model').optional({ nullable: true }).trim().isLength({ max: 60 }),
  body('vehicle_color').optional({ nullable: true }).trim().isLength({ max: 30 }),
];

module.exports = {
  ALLOWED_VEHICLE_TYPES,
  ALLOWED_VEHICLE_FIELDS,
  listVehiclesQueryRules,
  vehicleBodyValidationRules,
};
