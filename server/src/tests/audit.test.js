const AuditService = require('../services/auditService');
const { pool } = require('../config/db');

describe('Audit Log Functionality', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('Records audit entry with details JSON', async () => {
    const querySpy = jest.spyOn(pool, 'query').mockResolvedValue([{ insertId: 1 }]);

    await AuditService.logAction({
      actor_id: 1,
      actor_name: 'admin',
      action: 'UPDATE_FINE',
      entity: 'fine',
      entity_id: 'Over Speeding',
      details: { oldAmount: 1500, newAmount: 2000 },
      ip: '127.0.0.1',
    });

    expect(querySpy).toHaveBeenCalled();
    const sql = querySpy.mock.calls[0][0];
    const params = querySpy.mock.calls[0][1];
    expect(sql).toContain('INSERT INTO audit_log');
    expect(params[2]).toBe('UPDATE_FINE');
    expect(params[3]).toBe('fine');
    expect(params[5]).toContain('"newAmount":2000');
  });

  test('Retrieves paginated audit log with parsed JSON', async () => {
    jest.spyOn(pool, 'query').mockImplementation((sql) => {
      if (sql.includes('COUNT(*) AS total')) {
        return [[{ total: 1 }]];
      }
      return [
        [
          {
            id: 1,
            actor_name: 'admin',
            action: 'CREATE',
            entity: 'vehicle',
            entity_id: '10',
            details: '{"plate_no":"KA-01-AB-1234"}',
            created_at: '2026-11-20T10:00:00Z',
          },
        ],
      ];
    });

    const res = await AuditService.listAuditLogs({ page: 1, pageSize: 20 });
    expect(res.total).toBe(1);
    expect(res.items[0].details).toEqual({ plate_no: 'KA-01-AB-1234' });
  });
});
