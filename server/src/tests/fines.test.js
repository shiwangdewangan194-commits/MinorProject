const request = require('supertest');
const bcrypt = require('bcryptjs');
const createApp = require('../app');
const FinesService = require('../services/finesService');
const db = require('../config/db');

describe('Fines CRUD and Role Authorisation Gates', () => {
  let app;
  let officerCookie;
  let officerCsrf;

  beforeAll(async () => {
    app = createApp();

    jest.spyOn(db, 'getDbStatus').mockReturnValue(true);
    jest.spyOn(db, 'checkDbConnection').mockResolvedValue(true);

    const meRes = await request(app).get('/api/auth/me');
    const initCsrf = meRes.body.csrfToken;
    const initCookie = meRes.headers['set-cookie'];

    const officerHash = bcrypt.hashSync('officer123', 8);

    jest.spyOn(db.pool, 'query').mockResolvedValueOnce([
      [
        {
          id: 2,
          username: 'officer_rajesh',
          password_hash: officerHash,
          name: 'Rajesh Kumar',
          role: 'officer',
          badge_no: 'OFF-101',
          zone: 'North Zone',
        },
      ],
    ]);

    const loginRes = await request(app)
      .post('/api/auth/login')
      .set('Cookie', initCookie)
      .set('X-CSRF-Token', initCsrf)
      .send({ username: 'officer_rajesh', password: 'officer123', role: 'officer' });

    officerCookie = loginRes.headers['set-cookie'];
    officerCsrf = loginRes.body.csrfToken;
  });

  beforeEach(() => {
    jest.spyOn(db, 'getDbStatus').mockReturnValue(true);
    jest.spyOn(db, 'checkDbConnection').mockResolvedValue(true);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('Officer receives 403 on PUT /api/fines/:type', async () => {
    const res = await request(app)
      .put('/api/fines/Over%20Speeding')
      .set('Cookie', officerCookie)
      .set('X-CSRF-Token', officerCsrf)
      .send({ amount: 2000, is_active: true });

    expect(res.status).toBe(403);
    expect(res.body.error).toBe('FORBIDDEN');
  });

  test('FinesService validates fine amount between 1 and 100,000', async () => {
    await expect(
      FinesService.updateFine('Over Speeding', { amount: 0 })
    ).rejects.toMatchObject({
      status: 400,
      code: 'INVALID_FINE_AMOUNT',
    });

    await expect(
      FinesService.updateFine('Over Speeding', { amount: 150000 })
    ).rejects.toMatchObject({
      status: 400,
      code: 'INVALID_FINE_AMOUNT',
    });
  });
});
