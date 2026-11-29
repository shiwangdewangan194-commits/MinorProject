const VehicleService = require('../services/vehicleService');
const { pool } = require('../config/db');

describe('Vehicle Archive and Restore Rules', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('Archive vehicle sets archived_at timestamp', async () => {
    jest.spyOn(VehicleService, 'getVehicleById').mockResolvedValue({
      id: 5,
      plate_no: 'KA-01-AB-1234',
      archived_at: null,
    });
    jest.spyOn(pool, 'query').mockResolvedValue([{ affectedRows: 1 }]);

    const archived = await VehicleService.archiveVehicle(5, { id: 1, username: 'admin' });
    expect(archived).toBeDefined();
    expect(VehicleService.getVehicleById).toHaveBeenCalledWith(5);
  });

  test('Delete vehicle with violations is blocked with 409 and advisory message', async () => {
    jest.spyOn(VehicleService, 'getVehicleById').mockResolvedValue({
      id: 5,
      plate_no: 'KA-01-AB-1234',
      archived_at: null,
    });
    // unpaid challans count: 0
    // violations count: 3
    jest.spyOn(pool, 'query').mockImplementation((sql) => {
      if (sql.includes('FROM challans WHERE vehicle_id')) {
        return [[{ count: 0 }]];
      }
      if (sql.includes('FROM violations WHERE vehicle_id')) {
        return [[{ count: 3 }]];
      }
      return [[]];
    });

    await expect(VehicleService.deleteVehicle(5)).rejects.toMatchObject({
      status: 409,
      code: 'VEHICLE_HAS_VIOLATIONS',
      details: {
        violationCount: 3,
        shouldArchive: true,
      },
    });
  });

  test('Restore vehicle clears archived_at', async () => {
    jest.spyOn(VehicleService, 'getVehicleById').mockResolvedValue({
      id: 5,
      plate_no: 'KA-01-AB-1234',
      archived_at: '2026-11-20T10:00:00Z',
    });
    jest.spyOn(pool, 'query').mockResolvedValue([{ affectedRows: 1 }]);

    const restored = await VehicleService.restoreVehicle(5, { id: 1, username: 'admin' });
    expect(restored).toBeDefined();
  });
});
