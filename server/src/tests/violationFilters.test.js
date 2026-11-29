const ViolationService = require('../services/violationService');
const { pool } = require('../config/db');

describe('Violation Filters, Pagination, and Sorting', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('Filters by violation type, officer ID, and date range', async () => {
    let capturedCountSql = '';
    let capturedListSql = '';

    jest.spyOn(pool, 'query').mockImplementation((sql) => {
      if (sql.includes('COUNT(*) AS total')) {
        capturedCountSql = sql;
        return [[{ total: 2 }]];
      }
      capturedListSql = sql;
      return [[{ id: 1, violation_type: 'Over Speeding', fine_amount: 1500 }]];
    });

    const res = await ViolationService.listViolations({
      page: 1,
      pageSize: 10,
      type: 'Over Speeding',
      officerId: 2,
      from: '2026-11-01',
      to: '2026-11-20',
      sort: 'fine_amount',
      dir: 'asc',
    });

    expect(res.total).toBe(2);
    expect(capturedCountSql).toContain('v.violation_type = ?');
    expect(capturedCountSql).toContain('v.officer_id = ?');
    expect(capturedCountSql).toContain('v.created_at >= ?');
    expect(capturedCountSql).toContain('v.created_at <= ?');
    expect(capturedListSql).toContain('ORDER BY v.fine_amount ASC');
  });

  test('Defaults to safe sort column when unknown sort parameter is supplied', async () => {
    let capturedListSql = '';

    jest.spyOn(pool, 'query').mockImplementation((sql) => {
      if (sql.includes('COUNT(*) AS total')) {
        return [[{ total: 1 }]];
      }
      capturedListSql = sql;
      return [[{ id: 1 }]];
    });

    await ViolationService.listViolations({
      sort: 'malicious_column; DROP TABLE users;',
      dir: 'invalid_dir',
    });

    expect(capturedListSql).toContain('ORDER BY v.id DESC');
  });
});
