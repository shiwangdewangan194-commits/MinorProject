const StatsService = require('../services/statsService');
const { pool } = require('../config/db');

describe('Notification Counts and Overdue Calculation', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('Calculates overdue unpaid challans (>30 days) and today violations count', async () => {
    jest.spyOn(pool, 'query').mockImplementation((sql) => {
      if (sql.includes("status = 'unpaid' AND issued_at < DATE_SUB")) {
        return [[{ overdueCount: 4 }]];
      }
      if (sql.includes('DATE(created_at) = CURDATE()')) {
        return [[{ todayCount: 7 }]];
      }
      return [[]];
    });

    const counts = await StatsService.getNotificationCounts();
    expect(counts.overdueChallans).toBe(4);
    expect(counts.todayViolations).toBe(7);
    expect(counts.totalAlerts).toBe(5); // 4 overdue + 1 (todayViolations active)
  });
});
