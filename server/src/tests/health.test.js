const request = require('supertest');
const createApp = require('../app');
const db = require('../config/db');

describe('Health and DB Degraded Mode', () => {
  let app;

  beforeAll(() => {
    app = createApp();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('GET /api/health returns degraded and db: down when MySQL is unreachable', async () => {
    jest.spyOn(db, 'checkDbConnection').mockResolvedValue(false);

    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('degraded');
    expect(res.body.db).toBe('down');
    expect(typeof res.body.uptime).toBe('number');
  });

  test('Protected endpoint returns 503 DB_UNAVAILABLE when database is down', async () => {
    jest.spyOn(db, 'getDbStatus').mockReturnValue(false);
    jest.spyOn(db, 'checkDbConnection').mockResolvedValue(false);

    const res = await request(app).get('/api/vehicles');
    expect(res.status).toBe(503);
    expect(res.body.error).toBe('DB_UNAVAILABLE');
    expect(res.body.message).toMatch(/Database is not connected/i);
  });

  test('GET /api/health returns ok when database is reachable', async () => {
    jest.spyOn(db, 'checkDbConnection').mockResolvedValue(true);

    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.db).toBe('connected');
  });
});
