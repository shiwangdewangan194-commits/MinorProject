const ChallanService = require('../services/challanService');
const { pool } = require('../config/db');

describe('Challan Payment and Transaction Rules', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('Pay twice returns 409 (This challan is already paid)', async () => {
    // 1st query: conditional UPDATE affects 0 rows because status is already 'paid'
    jest.spyOn(pool, 'query').mockImplementation((sql) => {
      if (sql.includes('UPDATE challans SET status')) {
        return [{ affectedRows: 0 }];
      }
      if (sql.includes('SELECT id, status FROM challans')) {
        return [[{ id: 99, status: 'paid' }]];
      }
      return [[]];
    });

    await expect(ChallanService.payChallan(99)).rejects.toMatchObject({
      status: 409,
      code: 'ALREADY_PAID',
      message: 'This challan is already paid.',
    });
  });

  test('Conditional update handles concurrent payment race safely', async () => {
    // Simulate race where update affects 1 row for first officer, 0 for second
    let firstCall = true;
    jest.spyOn(pool, 'query').mockImplementation((sql) => {
      if (sql.includes('UPDATE challans SET status')) {
        if (firstCall) {
          firstCall = false;
          return [{ affectedRows: 1 }];
        }
        return [{ affectedRows: 0 }];
      }
      if (sql.includes('WHERE c.id = ?')) {
        return [[{ id: 99, status: 'paid', total_amount: 1500 }]];
      }
      if (sql.includes('SELECT id, status FROM challans')) {
        return [[{ id: 99, status: 'paid' }]];
      }
      return [[]];
    });

    // 1st request succeeds
    const res1 = await ChallanService.payChallan(99);
    expect(res1.status).toBe('paid');

    // 2nd concurrent request fails with 409
    await expect(ChallanService.payChallan(99)).rejects.toMatchObject({
      status: 409,
      code: 'ALREADY_PAID',
    });
  });
});
