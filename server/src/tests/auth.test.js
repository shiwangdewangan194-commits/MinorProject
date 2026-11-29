const request = require('supertest');
const bcrypt = require('bcryptjs');
const createApp = require('../app');
const db = require('../config/db');

describe('Authentication and Security (Auth Quality Gates)', () => {
  let app;
  const dummyPasswordHash = bcrypt.hashSync('admin123', 8);

  beforeAll(() => {
    app = createApp();
  });

  beforeEach(() => {
    jest.spyOn(db, 'getDbStatus').mockReturnValue(true);
    jest.spyOn(db, 'checkDbConnection').mockResolvedValue(true);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('CSRF missing on POST request returns 403', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ username: 'admin', password: 'admin123', role: 'admin' });

    expect(res.status).toBe(403);
    expect(res.body.error).toBe('CSRF_INVALID');
  });

  test('GET /api/auth/me issues CSRF token and unauthenticated session', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(200);
    expect(res.body.user).toBeNull();
    expect(typeof res.body.csrfToken).toBe('string');
    expect(res.headers['set-cookie']).toBeDefined();
  });

  test('Login fails with 401 for wrong password', async () => {
    // 1. Get CSRF token and session cookie
    const meRes = await request(app).get('/api/auth/me');
    const csrfToken = meRes.body.csrfToken;
    const cookie = meRes.headers['set-cookie'];

    // Mock DB user lookup
    jest.spyOn(db.pool, 'query').mockResolvedValueOnce([
      [
        {
          id: 1,
          username: 'admin',
          password_hash: dummyPasswordHash,
          name: 'Chief Controller',
          role: 'admin',
          badge_no: 'ADM-001',
          zone: 'HQ',
        },
      ],
    ]);

    const res = await request(app)
      .post('/api/auth/login')
      .set('Cookie', cookie)
      .set('X-CSRF-Token', csrfToken)
      .send({ username: 'admin', password: 'wrongpassword', role: 'admin' });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('INVALID_CREDENTIALS');
    expect(res.body.message).toBe('Invalid username or password');
  });

  test('Login returns 403 when user attempts wrong role tab (Role Mismatch)', async () => {
    const meRes = await request(app).get('/api/auth/me');
    const csrfToken = meRes.body.csrfToken;
    const cookie = meRes.headers['set-cookie'];

    jest.spyOn(db.pool, 'query').mockResolvedValueOnce([
      [
        {
          id: 1,
          username: 'admin',
          password_hash: dummyPasswordHash,
          name: 'Chief Controller',
          role: 'admin',
          badge_no: 'ADM-001',
          zone: 'HQ',
        },
      ],
    ]);

    // Role tab selected: officer, but account is admin
    const res = await request(app)
      .post('/api/auth/login')
      .set('Cookie', cookie)
      .set('X-CSRF-Token', csrfToken)
      .send({ username: 'admin', password: 'admin123', role: 'officer' });

    expect(res.status).toBe(403);
    expect(res.body.error).toBe('ROLE_MISMATCH');
    expect(res.body.message).toBe('This account is not an officer account.');
  });

  test('Login succeeds with valid credentials and matching role', async () => {
    const meRes = await request(app).get('/api/auth/me');
    const csrfToken = meRes.body.csrfToken;
    const cookie = meRes.headers['set-cookie'];

    jest.spyOn(db.pool, 'query').mockResolvedValueOnce([
      [
        {
          id: 1,
          username: 'admin',
          password_hash: dummyPasswordHash,
          name: 'Chief Controller',
          role: 'admin',
          badge_no: 'ADM-001',
          zone: 'HQ',
        },
      ],
    ]);

    const res = await request(app)
      .post('/api/auth/login')
      .set('Cookie', cookie)
      .set('X-CSRF-Token', csrfToken)
      .send({ username: 'admin', password: 'admin123', role: 'admin' });

    expect(res.status).toBe(200);
    expect(res.body.user).toBeDefined();
    expect(res.body.user.username).toBe('admin');
    expect(res.body.user.role).toBe('admin');
    expect(typeof res.body.csrfToken).toBe('string');
  });

  test('Logout cleanly terminates session', async () => {
    const meRes = await request(app).get('/api/auth/me');
    const csrfToken = meRes.body.csrfToken;
    const cookie = meRes.headers['set-cookie'];

    const res = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', cookie)
      .set('X-CSRF-Token', csrfToken);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});
