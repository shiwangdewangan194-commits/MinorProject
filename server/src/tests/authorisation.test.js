const request = require('supertest');
const bcrypt = require('bcryptjs');
const createApp = require('../app');
const db = require('../config/db');

describe('Role Authorisation Gates', () => {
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
          zone: 'North',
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

  test('Officer receives 403 on POST /api/officers', async () => {
    const res = await request(app)
      .post('/api/officers')
      .set('Cookie', officerCookie)
      .set('X-CSRF-Token', officerCsrf)
      .send({
        username: 'new_officer',
        password: 'password123',
        name: 'New Officer',
        role: 'officer',
      });

    expect(res.status).toBe(403);
    expect(res.body.error).toBe('FORBIDDEN');
  });

  test('Officer receives 403 on GET /api/reports/summary', async () => {
    const res = await request(app)
      .get('/api/reports/summary')
      .set('Cookie', officerCookie);

    expect(res.status).toBe(403);
    expect(res.body.error).toBe('FORBIDDEN');
  });

  test('Officer receives 403 on POST /api/admin/reset', async () => {
    const res = await request(app)
      .post('/api/admin/reset')
      .set('Cookie', officerCookie)
      .set('X-CSRF-Token', officerCsrf)
      .send({ confirmation: 'RESET' });

    expect(res.status).toBe(403);
    expect(res.body.error).toBe('FORBIDDEN');
  });
});
