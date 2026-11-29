const StatsService = require('../services/statsService');
const { pool } = require('../config/db');

describe('CSV Report Export and Formula Injection Defense', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('Prepends UTF-8 BOM and sanitizes formula injection characters (=, +, -, @)', async () => {
    jest.spyOn(pool, 'query').mockResolvedValue([
      [
        {
          challan_no: '=cmd|/c calc!A0', // Potential formula injection
          plate_no: '+KA-01-AB-1234',
          owner_name: '@Hacker',
          vehicle_type: 'Car',
          violation_type: '-Drunk Driving',
          total_amount: 5000,
          status: 'paid',
          issued_at: '2026-11-20T10:00:00Z',
          paid_at: '2026-11-21T10:00:00Z',
          officer_name: 'Rajesh Kumar',
        },
      ],
    ]);

    const csv = await StatsService.exportCsv({ type: 'challans' });

    // Verify UTF-8 BOM at the very start
    expect(csv.charCodeAt(0)).toBe(0xfeff);

    // Verify leading injection characters have been neutralized with a single quote prefix
    expect(csv).toContain("\"'=cmd|/c calc!A0\"");
    expect(csv).toContain("\"'+KA-01-AB-1234\"");
    expect(csv).toContain("\"'@Hacker\"");
    expect(csv).toContain("\"'-Drunk Driving\"");
  });
});
