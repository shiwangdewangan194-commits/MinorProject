const net = require('net');
const path = require('path');
const { spawn } = require('child_process');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const createApp = require('../app');
const db = require('../config/db');
const env = require('../config/env');
const logger = require('../utils/logger');
const { verifyCsrf, safeCompareStrings } = require('../middleware/csrf');
const errorHandler = require('../middleware/errorHandler');
const ViolationService = require('../services/violationService');

describe('Security Hardening, Transactions, Error Handling & Graceful Shutdown', () => {
  let app;
  const adminHash = bcrypt.hashSync('admin123', 10);

  beforeAll(() => {
    app = createApp();
  });

  beforeEach(() => {
    jest.spyOn(db, 'getDbStatus').mockReturnValue(true);
    jest.spyOn(db, 'checkDbConnection').mockResolvedValue(true);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  async function getAnonSession(targetApp = app) {
    const res = await request(targetApp).get('/api/auth/me');
    return {
      csrfToken: res.body.csrfToken,
      cookie: res.headers['set-cookie'] || [],
    };
  }

  async function loginAs(
    { username = 'admin', password = 'admin123', role = 'admin' } = {},
    targetApp = app
  ) {
    const { csrfToken, cookie } = await getAnonSession(targetApp);
    jest.spyOn(db.pool, 'query').mockResolvedValueOnce([
      [
        {
          id: role === 'admin' ? 1 : 2,
          username,
          password_hash: adminHash,
          name: role === 'admin' ? 'Chief Controller Sharma' : 'Rajesh Kumar',
          role,
          badge_no: role === 'admin' ? 'ADM-001' : 'OFF-101',
          zone: role === 'admin' ? 'Headquarters' : 'North Zone',
        },
      ],
    ]);

    const res = await request(targetApp)
      .post('/api/auth/login')
      .set('Cookie', cookie)
      .set('X-CSRF-Token', csrfToken)
      .send({ username, password, role });

    return {
      res,
      cookie: res.headers['set-cookie'] || cookie,
      csrfToken: res.body.csrfToken || csrfToken,
    };
  }

  test('Session ID rotates on login and session cookie clears on logout', async () => {
    const anon = await getAnonSession();
    const initialSidMatch = (anon.cookie[0] || '').match(/connect\.sid=([^;]+)/);
    expect(initialSidMatch).toBeTruthy();

    jest.spyOn(db.pool, 'query').mockResolvedValueOnce([
      [
        {
          id: 1,
          username: 'admin',
          password_hash: adminHash,
          name: 'Chief Controller Sharma',
          role: 'admin',
          badge_no: 'ADM-001',
          zone: 'Headquarters',
        },
      ],
    ]);

    const loginRes = await request(app)
      .post('/api/auth/login')
      .set('Cookie', anon.cookie)
      .set('X-CSRF-Token', anon.csrfToken)
      .send({ username: 'admin', password: 'admin123', role: 'admin' });

    expect(loginRes.status).toBe(200);
    const loginCookie = loginRes.headers['set-cookie']?.[0] || '';
    const rotatedSidMatch = loginCookie.match(/connect\.sid=([^;]+)/);
    expect(rotatedSidMatch).toBeTruthy();
    expect(rotatedSidMatch[1]).not.toBe(initialSidMatch[1]);
    expect(loginCookie).toMatch(/HttpOnly/i);
    expect(loginCookie).toMatch(/SameSite=Lax/i);

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', loginRes.headers['set-cookie'])
      .set('X-CSRF-Token', loginRes.body.csrfToken);

    expect(logoutRes.status).toBe(200);
    const clearCookie = logoutRes.headers['set-cookie']?.[0] || '';
    expect(clearCookie).toMatch(/connect\.sid=;/);
  });

  test('CORS allows configured origins and rejects disallowed origins with 403', async () => {
    const allowedRes = await request(app).get('/api/health').set('Origin', 'http://localhost:5173');
    expect(allowedRes.status).toBe(200);
    expect(allowedRes.headers['access-control-allow-origin']).toBe('http://localhost:5173');

    const blockedRes = await request(app)
      .get('/api/health')
      .set('Origin', 'https://evil-attacker.example');
    expect(blockedRes.status).toBe(403);
    expect(blockedRes.body.error).toBe('CORS_NOT_ALLOWED');
  });

  test('Environment-aware CSP removes unsafe script sources and enforces Secure cookies in production', async () => {
    const prevNodeEnv = process.env.NODE_ENV;
    const prevCookieSecure = process.env.COOKIE_SECURE;

    try {
      process.env.NODE_ENV = 'development';
      delete process.env.COOKIE_SECURE;
      const devApp = createApp();
      const devRes = await request(devApp).get('/api/health');
      expect(devRes.headers['content-security-policy']).toContain("'unsafe-inline'");
      expect(env.getSessionCookieOptions().secure).toBe(false);

      process.env.NODE_ENV = 'production';
      delete process.env.COOKIE_SECURE;
      const prodApp = createApp();
      const prodRes = await request(prodApp).get('/api/health');
      const prodCsp = prodRes.headers['content-security-policy'];
      expect(prodCsp).toContain("script-src 'self'");
      expect(prodCsp).not.toMatch(/script-src[^;]*'unsafe-inline'/);
      expect(prodCsp).not.toMatch(/script-src[^;]*'unsafe-eval'/);
      expect(prodCsp).toContain('upgrade-insecure-requests');
      expect(env.getSessionCookieOptions().secure).toBe(true);
      expect(env.getSessionCookieClearOptions().secure).toBe(true);
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
      if (prevCookieSecure === undefined) {
        delete process.env.COOKIE_SECURE;
      } else {
        process.env.COOKIE_SECURE = prevCookieSecure;
      }
    }
  });

  test('CSRF helper uses timing-safe string comparison and guards mutating requests', () => {
    expect(safeCompareStrings('abc123', 'abc123')).toBe(true);
    expect(safeCompareStrings('abc123', 'abc124')).toBe(false);
    expect(safeCompareStrings('short', 'much-longer-token')).toBe(false);
    expect(safeCompareStrings(null, 'abc')).toBe(false);

    const nextSafe = jest.fn();
    verifyCsrf({ method: 'GET' }, {}, nextSafe);
    verifyCsrf({ method: 'HEAD' }, {}, nextSafe);
    verifyCsrf({ method: 'OPTIONS' }, {}, nextSafe);
    expect(nextSafe).toHaveBeenCalledTimes(3);

    const makeRes = () => {
      const res = {};
      res.status = jest.fn().mockReturnValue(res);
      res.json = jest.fn().mockReturnValue(res);
      return res;
    };

    const resNoSess = makeRes();
    verifyCsrf({ method: 'POST', headers: {} }, resNoSess, jest.fn());
    expect(resNoSess.status).toHaveBeenCalledWith(403);

    const resArrayMismatch = makeRes();
    verifyCsrf(
      {
        method: 'DELETE',
        session: { csrfToken: 'token-123456' },
        headers: { 'x-csrf-token': ['wrong-123456'] },
      },
      resArrayMismatch,
      jest.fn()
    );
    expect(resArrayMismatch.status).toHaveBeenCalledWith(403);
    expect(resArrayMismatch.json).toHaveBeenCalledWith(
      expect.objectContaining({ error: 'CSRF_INVALID' })
    );
  });

  test('Numeric :id route params reject invalid IDs with 400 VALIDATION_ERROR', async () => {
    const { cookie, csrfToken } = await loginAs();
    const querySpy = jest.spyOn(db.pool, 'query');
    querySpy.mockClear();

    const badVehicle = await request(app).get('/api/vehicles/abc').set('Cookie', cookie);
    expect(badVehicle.status).toBe(400);
    expect(badVehicle.body.error).toBe('VALIDATION_ERROR');

    const zeroVehicle = await request(app).get('/api/vehicles/0').set('Cookie', cookie);
    expect(zeroVehicle.status).toBe(400);

    const badChallan = await request(app).get('/api/challans/1.5').set('Cookie', cookie);
    expect(badChallan.status).toBe(400);

    const badOfficer = await request(app)
      .put('/api/officers/-3/zone')
      .set('Cookie', cookie)
      .set('X-CSRF-Token', csrfToken)
      .send({ zone: 'West' });
    expect(badOfficer.status).toBe(400);

    expect(querySpy).not.toHaveBeenCalled();
  });

  test('Login and change-password rate limiters key by username+IP and set Retry-After', async () => {
    const prevSkip = process.env.SKIP_RATE_LIMIT;
    const prevLimit = process.env.LOGIN_RATE_LIMIT;

    try {
      process.env.SKIP_RATE_LIMIT = 'false';
      process.env.LOGIN_RATE_LIMIT = '2';

      const anon = await getAnonSession();
      jest.spyOn(db.pool, 'query').mockResolvedValue([[]]);

      for (let i = 0; i < 2; i++) {
        const failRes = await request(app)
          .post('/api/auth/login')
          .set('Cookie', anon.cookie)
          .set('X-CSRF-Token', anon.csrfToken)
          .send({ username: 'user_alpha', password: 'wrongpassword', role: 'officer' });
        expect(failRes.status).toBe(401);
      }

      const throttledRes = await request(app)
        .post('/api/auth/login')
        .set('Cookie', anon.cookie)
        .set('X-CSRF-Token', anon.csrfToken)
        .send({ username: 'user_alpha', password: 'wrongpassword', role: 'officer' });

      expect(throttledRes.status).toBe(429);
      expect(throttledRes.body.error).toBe('TOO_MANY_REQUESTS');
      expect(Number(throttledRes.headers['retry-after'])).toBeGreaterThan(0);

      // Different username from same IP is tracked independently
      const otherUserRes = await request(app)
        .post('/api/auth/login')
        .set('Cookie', anon.cookie)
        .set('X-CSRF-Token', anon.csrfToken)
        .send({ username: 'user_beta', password: 'wrongpassword', role: 'officer' });
      expect(otherUserRes.status).toBe(401);

      // Authenticated user hits change-password rate limit after 2 attempts
      const { cookie: officerCookie, csrfToken: officerCsrf } = await loginAs({
        username: 'officer_rajesh',
        role: 'officer',
      });
      // First call to findAuthById rejects wrong current password cleanly
      jest.spyOn(db.pool, 'query').mockResolvedValue([
        [
          {
            id: 2,
            username: 'officer_rajesh',
            password_hash: adminHash,
            name: 'Rajesh Kumar',
          },
        ],
      ]);

      for (let i = 0; i < 2; i++) {
        const cpRes = await request(app)
          .post('/api/auth/change-password')
          .set('Cookie', officerCookie)
          .set('X-CSRF-Token', officerCsrf)
          .send({ currentPassword: 'wrongpassword', newPassword: 'NewPassword99!' });
        expect(cpRes.status).toBe(401);
      }

      const cpLimited = await request(app)
        .post('/api/auth/change-password')
        .set('Cookie', officerCookie)
        .set('X-CSRF-Token', officerCsrf)
        .send({ currentPassword: 'wrongpassword', newPassword: 'NewPassword99!' });
      expect(cpLimited.status).toBe(429);
      expect(Number(cpLimited.headers['retry-after'])).toBeGreaterThan(0);
    } finally {
      process.env.SKIP_RATE_LIMIT = prevSkip || 'true';
      if (prevLimit === undefined) {
        delete process.env.LOGIN_RATE_LIMIT;
      } else {
        process.env.LOGIN_RATE_LIMIT = prevLimit;
      }
    }
  });

  test('Unknown API endpoint returns structured 404 NOT_FOUND', async () => {
    const res = await request(app).get('/api/does-not-exist-route');
    expect(res.status).toBe(404);
    expect(res.body.error).toBe('NOT_FOUND');
  });

  test('errorHandler maps SQL driver codes cleanly and masks internal SQL/stack details', () => {
    const req = { id: 'req-test-1', originalUrl: '/api/test', method: 'POST', headers: {} };
    const runErr = (err) => {
      const res = {
        statusCode: 200,
        body: null,
        status(code) {
          this.statusCode = code;
          return this;
        },
        json(payload) {
          this.body = payload;
          return this;
        },
      };
      errorHandler(err, req, res, () => {});
      return res;
    };

    expect(runErr({ code: 'ER_DUP_ENTRY' }).statusCode).toBe(409);
    expect(runErr({ code: 'ER_NO_REFERENCED_ROW_2' }).statusCode).toBe(400);
    expect(runErr({ code: 'ER_ROW_IS_REFERENCED_2' }).statusCode).toBe(409);
    expect(runErr({ code: 'ER_DATA_TOO_LONG' }).statusCode).toBe(400);
    expect(runErr({ code: 'ECONNREFUSED' }).statusCode).toBe(503);
    expect(runErr({ type: 'entity.parse.failed' }).statusCode).toBe(400);

    const leakedSqlRes = runErr({
      code: 'ER_BAD_FIELD_ERROR',
      sqlState: '42S22',
      sqlMessage: "Unknown column 'secret_internal_col' in 'field list'",
      message: 'SQL syntax leaked',
    });
    expect(leakedSqlRes.statusCode).toBe(500);
    expect(leakedSqlRes.body.error).toBe('INTERNAL_SERVER_ERROR');
    expect(JSON.stringify(leakedSqlRes.body)).not.toContain('secret_internal_col');
    expect(JSON.stringify(leakedSqlRes.body)).not.toContain('SQL syntax leaked');
  });

  test('Logger redacts passwordHash, session cookies, long hex tokens, API keys, and bodies', () => {
    const prevKey = process.env.AI_API_KEY;
    try {
      process.env.AI_API_KEY = 'AIzaSyFakeKey9876543210';

      const sanitized = logger.sanitizeObject({
        passwordHash: '$2a$12$superSecretHashValue123456',
        cookie: 'connect.sid=s%3ArawSessionSecret999',
        sessionToken: '0123456789abcdef0123456789abcdef',
        AI_API_KEY: 'AIzaSyFakeKey9876543210',
        body: { password: 'MyPlainPassword!' },
        nestedString: 'session s%3AinnerSecret.sig hex 0123456789abcdef0123456789abcdef',
      });

      const rawText = logger.sanitizeStringValue(
        'Leaked key AIzaSyFakeKey9876543210 and s%3Aabcdef123456.sig and 0123456789abcdef0123456789abcdef'
      );

      expect(sanitized.passwordHash).toBe('[REDACTED]');
      expect(sanitized.cookie).toBe('[REDACTED]');
      expect(sanitized.sessionToken).toBe('[REDACTED]');
      expect(sanitized.AI_API_KEY).toBe('[REDACTED]');
      expect(sanitized.body).toBe('[BODY_REDACTED]');
      expect(sanitized.nestedString).toContain('[REDACTED_SESSION]');
      expect(sanitized.nestedString).toContain('[REDACTED_HEX]');
      expect(rawText).not.toContain('AIzaSyFakeKey9876543210');
      expect(rawText).not.toContain('abcdef123456');
      expect(rawText).not.toContain('0123456789abcdef0123456789abcdef');
    } finally {
      if (prevKey === undefined) {
        delete process.env.AI_API_KEY;
      } else {
        process.env.AI_API_KEY = prevKey;
      }
    }
  });

  test('checkDbConnection marks DB degraded after 2s timeout when pool stalls', async () => {
    db.checkDbConnection.mockRestore();
    db.getDbStatus.mockRestore();
    jest.useFakeTimers();
    jest.spyOn(db.pool, 'getConnection').mockImplementation(() => new Promise(() => {}));

    const checkPromise = db.checkDbConnection();
    await jest.advanceTimersByTimeAsync(2100);
    const healthy = await checkPromise;

    expect(healthy).toBe(false);
    expect(db.getDbStatus()).toBe(false);
  });

  test('ViolationService.recordViolation rolls back transaction if second insert fails', async () => {
    const conn = {
      beginTransaction: jest.fn().mockResolvedValue(),
      query: jest
        .fn()
        // 1. Insert into violations succeeds
        .mockResolvedValueOnce([{ insertId: 77 }])
        // 2. Insert into challans fails
        .mockRejectedValueOnce(new Error('Simulated challans write failure')),
      commit: jest.fn().mockResolvedValue(),
      rollback: jest.fn().mockResolvedValue(),
      release: jest.fn(),
    };

    jest.spyOn(db.pool, 'getConnection').mockResolvedValueOnce(conn);
    // Mock VehicleService lookup (single query for vehicle by ID)
    jest.spyOn(db.pool, 'query').mockResolvedValueOnce([
      [
        {
          id: 5,
          plate_no: 'MH12AB1234',
          owner_name: 'Ravi Sharma',
          archived_at: null,
        },
      ],
    ]);

    await expect(
      ViolationService.recordViolation({
        vehicle_id: 5,
        violation_type: 'No Helmet',
        location: 'MG Road',
        officer_id: 2,
        officer_name: 'Rajesh Kumar',
      })
    ).rejects.toThrow('Simulated challans write failure');

    expect(conn.beginTransaction).toHaveBeenCalledTimes(1);
    expect(conn.rollback).toHaveBeenCalledTimes(1);
    expect(conn.commit).not.toHaveBeenCalled();
    expect(conn.release).toHaveBeenCalledTimes(1);
  });

  test('Server gracefulShutdown closes HTTP server, DB pool, and exits cleanly with code 0', async () => {
    const freePort = await new Promise((resolve, reject) => {
      const probe = net.createServer();
      probe.once('error', reject);
      probe.listen(0, '127.0.0.1', () => {
        const { port } = probe.address();
        probe.close(() => resolve(port));
      });
    });

    const serverPath = path.resolve(__dirname, '../server.js').replace(/\\/g, '/');
    const inlineHarness = `
      const server = require(${JSON.stringify(serverPath)});
      server.on('listening', () => {
        const addr = server.address();
        if (process.send) process.send({ type: 'ready', port: addr && addr.port });
      });
      process.on('message', (msg) => {
        if (msg && msg.type === 'shutdown') {
          server.gracefulShutdown('SIGTERM');
        }
      });
    `;

    const result = await new Promise((resolve, reject) => {
      const child = spawn(process.execPath, ['-e', inlineHarness], {
        cwd: path.resolve(__dirname, '../..'),
        env: {
          ...process.env,
          NODE_ENV: 'development',
          PORT: String(freePort),
          CLIENT_ORIGIN: 'http://localhost:5173',
          SESSION_SECRET: 'test-session-secret-1234567890',
          DB_HOST: '127.0.0.1',
          DB_PORT: '59999',
          DB_USER: 'root',
          DB_NAME: 'minorproject',
        },
        stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
      });

      let output = '';
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          child.kill('SIGKILL');
          reject(new Error(`Graceful shutdown child timed out. Output:\n${output}`));
        }
      }, 10000);

      child.stdout.on('data', (d) => {
        output += d.toString();
      });
      child.stderr.on('data', (d) => {
        output += d.toString();
      });

      child.on('message', async (msg) => {
        if (msg?.type === 'ready' && msg.port) {
          try {
            const res = await fetch(`http://127.0.0.1:${msg.port}/api/health`);
            expect(res.status).toBe(200);
            child.send({ type: 'shutdown' });
          } catch (err) {
            if (!settled) {
              settled = true;
              clearTimeout(timer);
              child.kill('SIGKILL');
              reject(err);
            }
          }
        }
      });

      child.on('close', (code) => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve({ code, output });
        }
      });
    });

    expect(result.code).toBe(0);
    expect(result.output).toContain('HTTP server closed cleanly.');
    expect(result.output).toContain('Database pool and session store closed cleanly.');
    await expect(fetch(`http://127.0.0.1:${freePort}/api/health`)).rejects.toThrow();
  }, 15000);
});
