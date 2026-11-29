const ViolationService = require('../services/violationService');
const VehicleService = require('../services/vehicleService');
const db = require('../config/db');

describe('Violation Business Rules and Calculations', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('Unknown vehicle returns 404', async () => {
    jest.spyOn(VehicleService, 'getVehicleByPlate').mockResolvedValueOnce(null);

    await expect(
      ViolationService.recordViolation({
        plate_no: 'KA-01-ZZ-9999',
        violation_type: 'Over Speeding',
        location: 'Ring Road',
        officer_id: 1,
        officer_name: 'Officer',
      })
    ).rejects.toMatchObject({
      status: 404,
      code: 'VEHICLE_NOT_FOUND',
      message: 'Vehicle not registered. Register the vehicle first.',
    });
  });

  test('Unknown violation type returns 400', async () => {
    await expect(
      ViolationService.recordViolation({
        plate_no: 'KA-01-AB-1234',
        violation_type: 'Random Custom Violation',
        location: 'Ring Road',
        officer_id: 1,
        officer_name: 'Officer',
      })
    ).rejects.toMatchObject({
      status: 400,
      code: 'INVALID_VIOLATION_TYPE',
    });
  });

  test('Fine computed server-side even if body sends fine_amount', async () => {
    jest.spyOn(VehicleService, 'getVehicleByPlate').mockResolvedValueOnce({
      id: 5,
      plate_no: 'KA-01-AB-1234',
      owner_name: 'Ramesh Patel',
    });

    const mockConn = {
      query: jest.fn().mockImplementation((sql) => {
        if (sql.includes('INSERT INTO violations')) {
          return [{ insertId: 42 }];
        }
        if (sql.includes('INSERT INTO challans')) {
          return [{ insertId: 88 }];
        }
        return [[]];
      }),
    };

    jest.spyOn(db, 'withTransaction').mockImplementation(async (callback) => {
      return await callback(mockConn);
    });

    // Attempt sending arbitrary low fine_amount (e.g. 50 rupees)
    const result = await ViolationService.recordViolation({
      plate_no: 'KA-01-AB-1234',
      violation_type: 'Drunk Driving', // Expected: 5000
      location: 'Highway 44',
      officer_id: 2,
      officer_name: 'Officer Rajesh',
      fine_amount: 50, // Ignored
    });

    expect(result.violation.fine_amount).toBe(5000);
    expect(result.challan.total_amount).toBe(5000);
    expect(result.challan.challan_no).toMatch(/^CHL-\d{14}-042$/);
  });
});
