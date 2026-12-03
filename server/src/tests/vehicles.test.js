const VehicleService = require('../services/vehicleService');
const { pool } = require('../config/db');

describe('Vehicle Business Rules', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('Invalid plate returns 400 with field error', async () => {
    await expect(
      VehicleService.createVehicle({
        plate_no: 'invalid-plate',
        owner_name: 'John Doe',
        owner_phone: '9876543210',
        vehicle_type: 'Car',
      })
    ).rejects.toMatchObject({
      status: 400,
      code: 'INVALID_PLATE',
    });
  });

  test('Invalid phone returns 400 (must be 10 digits starting with 6-9)', async () => {
    await expect(
      VehicleService.createVehicle({
        plate_no: 'KA-01-AB-1234',
        owner_name: 'John Doe',
        owner_phone: '12345', // invalid
        vehicle_type: 'Car',
      })
    ).rejects.toMatchObject({
      status: 400,
      code: 'INVALID_PHONE',
    });
  });

  test('Duplicate plate throws 409 with user-friendly message', async () => {
    const dupErr = new Error('Duplicate entry');
    dupErr.code = 'ER_DUP_ENTRY';
    jest.spyOn(pool, 'query').mockRejectedValueOnce(dupErr);

    await expect(
      VehicleService.createVehicle({
        plate_no: 'KA-01-AB-1234',
        owner_name: 'John Doe',
        owner_phone: '9876543210',
        vehicle_type: 'Car',
      })
    ).rejects.toMatchObject({
      status: 409,
      code: 'DUPLICATE_PLATE',
      message: 'This vehicle is already registered.',
    });
  });

  test('Vehicle delete blocked by unpaid challan (409)', async () => {
    // Mock getVehicleById
    jest.spyOn(VehicleService, 'getVehicleById').mockResolvedValueOnce({
      id: 10,
      plate_no: 'KA-01-AB-1234',
    });

    // Mock unpaid challan query returning count 1
    jest.spyOn(pool, 'query').mockResolvedValueOnce([[{ count: 1 }]]);

    await expect(VehicleService.deleteVehicle(10)).rejects.toMatchObject({
      status: 409,
      code: 'UNPAID_CHALLANS_EXIST',
    });
  });

  test('Plate change blocked when violations exist (409)', async () => {
    jest.spyOn(VehicleService, 'getVehicleById').mockResolvedValueOnce({
      id: 10,
      plate_no: 'KA-01-AB-1234',
    });

    // Mock violations count > 0
    jest.spyOn(pool, 'query').mockResolvedValueOnce([[{ count: 2 }]]);

    await expect(
      VehicleService.updateVehicle(10, {
        plate_no: 'MH-02-CD-5678', // Changed plate
        owner_name: 'John Doe',
        owner_phone: '9876543210',
        vehicle_type: 'Car',
      })
    ).rejects.toMatchObject({
      status: 409,
      code: 'PLATE_CHANGE_BLOCKED',
    });
  });
});
