const StatsService = require('../services/statsService');
const { pool } = require('../config/db');

describe('Stats and COALESCE Guarantees', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('Empty database returns numeric zeros (no nulls or NaN)', async () => {
    jest.spyOn(pool, 'query').mockImplementation((sql) => {
      if (sql.includes('SELECT') && sql.includes('totalVehicles')) {
        return [
          [
            {
              totalVehicles: 0,
              totalViolations: 0,
              revenueCollected: 0,
              pendingDues: 0,
              unpaidCount: 0,
            },
          ],
        ];
      }
      return [[]];
    });

    const stats = await StatsService.getDashboardStats();

    expect(stats.totalVehicles).toBe(0);
    expect(stats.totalViolations).toBe(0);
    expect(stats.revenueCollected).toBe(0);
    expect(stats.pendingDues).toBe(0);
    expect(stats.unpaidCount).toBe(0);
    expect(Number.isNaN(stats.revenueCollected)).toBe(false);
    expect(Number.isNaN(stats.pendingDues)).toBe(false);
    expect(Array.isArray(stats.recentViolations)).toBe(true);
    expect(Array.isArray(stats.activity)).toBe(true);
  });
});
