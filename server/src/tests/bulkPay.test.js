const ChallanService = require('../services/challanService');

describe('Bulk Payment Processing and Partial Failures', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('Bulk payment processes independent items and returns succeeded and failed lists', async () => {
    // Mock payChallan: succeed on ID 1, fail on ID 2
    jest.spyOn(ChallanService, 'payChallan').mockImplementation(async (id) => {
      if (id === 1) {
        return {
          id: 1,
          challan_no: 'CHL-20261129-001',
          plate_no: 'KA-01-AB-1234',
          total_amount: 1500,
          status: 'paid',
        };
      }
      const err = new Error('This challan is already paid.');
      err.status = 409;
      err.code = 'ALREADY_PAID';
      throw err;
    });

    const result = await ChallanService.bulkPayChallans([1, 2], { id: 1, username: 'admin' });

    expect(result.totalSucceeded).toBe(1);
    expect(result.totalFailed).toBe(1);
    expect(result.succeeded[0].challan_no).toBe('CHL-20261129-001');
    expect(result.failed[0].id).toBe(2);
    expect(result.failed[0].error).toBe('ALREADY_PAID');
  });

  test('Rejects bulk pay requests exceeding 50 items', async () => {
    const ids = Array.from({ length: 51 }, (_, i) => i + 1);
    await expect(ChallanService.bulkPayChallans(ids)).rejects.toMatchObject({
      status: 400,
      code: 'LIMIT_EXCEEDED',
    });
  });
});
