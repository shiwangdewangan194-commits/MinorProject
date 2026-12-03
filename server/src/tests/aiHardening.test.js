const request = require('supertest');
const bcrypt = require('bcryptjs');
const sharp = require('sharp');
const Transport = require('winston-transport');
const createApp = require('../app');
const db = require('../config/db');
const logger = require('../utils/logger');
const FinesService = require('../services/finesService');
const AuditService = require('../services/auditService');
const aiService = require('../services/aiService');
const providerModule = require('../ai/provider');
const { analyzeAnomalies } = require('../ai/anomaly');
const { seedData } = require('../db/seed');

class MemoryLogCapture extends Transport {
  constructor() {
    super();
    this.logs = [];
  }
  log(info, callback) {
    this.logs.push(JSON.stringify(info));
    callback();
  }
}

describe('AI Hardening, Concurrency, Error Mapping, Metrics, Seed & Privacy', () => {
  let app;
  const officerHash = bcrypt.hashSync('officer123', 8);
  const adminHash = bcrypt.hashSync('admin123', 8);
  const originalEnv = { ...process.env };

  async function loginAs(role = 'officer') {
    const meRes = await request(app).get('/api/auth/me');
    const csrfToken = meRes.body.csrfToken;
    const cookie = meRes.headers['set-cookie'];

    const username = role === 'admin' ? 'admin' : 'officer_rajesh';
    const password = role === 'admin' ? 'admin123' : 'officer123';
    const hash = role === 'admin' ? adminHash : officerHash;

    jest.spyOn(db.pool, 'query').mockResolvedValueOnce([
      [
        {
          id: role === 'admin' ? 1 : 2,
          username,
          password_hash: hash,
          name: role === 'admin' ? 'Chief Controller Sharma' : 'Rajesh Kumar',
          role,
          badge_no: role === 'admin' ? 'ADM-001' : 'OFF-101',
          zone: role === 'admin' ? 'Headquarters' : 'North Zone',
        },
      ],
    ]);

    const loginRes = await request(app)
      .post('/api/auth/login')
      .set('Cookie', cookie)
      .set('X-CSRF-Token', csrfToken)
      .send({ username, password, role });

    expect(loginRes.status).toBe(200);
    return {
      cookie: loginRes.headers['set-cookie'] || cookie,
      csrfToken: loginRes.body.csrfToken || csrfToken,
    };
  }

  beforeAll(() => {
    app = createApp();
  });

  beforeEach(() => {
    process.env.AI_PROVIDER = 'mock';
    process.env.AI_MONTHLY_LIMIT = '200';
    process.env.SKIP_RATE_LIMIT = 'true';
    providerModule.setProviderForTest(null);
    aiService.clearAiCachesForTest();
    jest.spyOn(db, 'getDbStatus').mockReturnValue(true);
    jest.spyOn(db, 'checkDbConnection').mockResolvedValue(true);
    jest.spyOn(AuditService, 'logAction').mockResolvedValue(undefined);
    jest.spyOn(FinesService, 'listFines').mockResolvedValue([
      { id: 1, violation_type: 'Over Speeding', amount: 1500, is_active: 1 },
      { id: 2, violation_type: 'Signal Jump', amount: 1000, is_active: 1 },
      { id: 3, violation_type: 'No Helmet', amount: 500, is_active: 1 },
    ]);
  });

  afterEach(() => {
    providerModule.setProviderForTest(null);
    jest.restoreAllMocks();
    process.env = { ...originalEnv };
  });

  describe('Section 3: Atomic Monthly Cap & Per-User Rate Limits', () => {
    test('20 parallel requests with cap of 10 results in exactly 10 provider calls and 10 AI_MONTHLY_LIMIT (429)', async () => {
      process.env.AI_MONTHLY_LIMIT = '10';
      const { cookie, csrfToken } = await loginAs('officer');

      let providerCalls = 0;
      providerModule.setProviderForTest({
        async suggestViolation() {
          providerCalls += 1;
          return { violationType: 'No Helmet', confidence: 0.9, reason: 'No helmet' };
        },
      });

      const requests = Array.from({ length: 20 }, () =>
        request(app)
          .post('/api/ai/suggest-violation')
          .set('Cookie', cookie)
          .set('X-CSRF-Token', csrfToken)
          .send({ description: 'Rider without helmet' })
      );

      const responses = await Promise.all(requests);
      const okCount = responses.filter((r) => r.status === 200).length;
      const limitCount = responses.filter(
        (r) => r.status === 429 && r.body.error === 'AI_MONTHLY_LIMIT'
      ).length;

      expect(providerCalls).toBe(10);
      expect(okCount).toBe(10);
      expect(limitCount).toBe(10);
    });

    test('rate limits are per user and not per IP', async () => {
      process.env.SKIP_RATE_LIMIT = 'false';
      process.env.AI_SUGGEST_RATE_LIMIT = '1';

      const officerSession = await loginAs('officer');
      const adminSession = await loginAs('admin');

      const off1 = await request(app)
        .post('/api/ai/suggest-violation')
        .set('Cookie', officerSession.cookie)
        .set('X-CSRF-Token', officerSession.csrfToken)
        .send({ description: 'Rider without helmet' });
      expect(off1.status).toBe(200);

      const off2 = await request(app)
        .post('/api/ai/suggest-violation')
        .set('Cookie', officerSession.cookie)
        .set('X-CSRF-Token', officerSession.csrfToken)
        .send({ description: 'Rider without helmet' });
      expect(off2.status).toBe(429);
      expect(off2.body.error).toBe('AI_RATE_LIMITED');

      // Different user on the exact same IP still succeeds
      const adm1 = await request(app)
        .post('/api/ai/suggest-violation')
        .set('Cookie', adminSession.cookie)
        .set('X-CSRF-Token', adminSession.csrfToken)
        .send({ description: 'Rider without helmet' });
      expect(adm1.status).toBe(200);
    });
  });

  describe('Section 4: Image Hardening (PNG, Text, Oversized Dimensions, EXIF GPS)', () => {
    test('real small PNG passes, renamed text fails, oversized dimension fails, EXIF GPS stripped', async () => {
      const { cookie, csrfToken } = await loginAs('officer');

      // 1. Small PNG with EXIF GPS/device info passes and EXIF is stripped
      const smallPng = await sharp({
        create: { width: 32, height: 32, channels: 3, background: { r: 240, g: 240, b: 240 } },
      })
        .withExif({ IFD0: { Make: 'FieldCam', Model: 'GPS-1' } })
        .png()
        .toBuffer();

      const mockSpy = jest.spyOn(providerModule.MockProvider.prototype, 'readPlateFromImage');
      const pngRes = await request(app)
        .post('/api/ai/plate-read')
        .set('Cookie', cookie)
        .set('X-CSRF-Token', csrfToken)
        .attach('image', smallPng, { filename: 'plate.png', contentType: 'image/png' });

      expect(pngRes.status).toBe(200);
      expect(pngRes.body.plate).toBe('KA-01-AB-1234');
      const sentBuffer = mockSpy.mock.calls[0][0];
      const sentMeta = await sharp(sentBuffer).metadata();
      expect(sentMeta.exif).toBeUndefined();

      // 2. Renamed text file fails magic-byte check
      const textBuf = Buffer.from('This is plain text pretending to be an image');
      const textRes = await request(app)
        .post('/api/ai/plate-read')
        .set('Cookie', cookie)
        .set('X-CSRF-Token', csrfToken)
        .attach('image', textBuf, { filename: 'notes.jpg', contentType: 'image/jpeg' });
      expect(textRes.status).toBe(400);
      expect(textRes.body.error).toBe('INVALID_IMAGE');

      // 3. Oversized dimension PNG (> 40 megapixels: 7000x7000 = 49 MP) compresses well under 5 MB but fails pixel limit
      const hugeDimPng = await sharp({
        create: { width: 7000, height: 7000, channels: 3, background: { r: 255, g: 255, b: 255 } },
      })
        .png({ compressionLevel: 9 })
        .toBuffer();
      expect(hugeDimPng.length).toBeLessThan(5 * 1024 * 1024);

      const dimRes = await request(app)
        .post('/api/ai/plate-read')
        .set('Cookie', cookie)
        .set('X-CSRF-Token', csrfToken)
        .attach('image', hugeDimPng, { filename: 'huge_dim.png', contentType: 'image/png' });
      expect(dimRes.status).toBe(413);
      expect(dimRes.body.error).toBe('IMAGE_DIMENSIONS_TOO_LARGE');
    });
  });

  describe('Section 5: Provider Error Mapping & Key Redaction', () => {
    test('maps timeout, quota/429, invalid key/401, 5xx, and malformed JSON without leaking AI_API_KEY', async () => {
      const fakeKey = 'FAKE_GEMINI_SECRET_KEY_TEST_987654';
      process.env.AI_API_KEY = fakeKey;
      const capture = new MemoryLogCapture();
      logger.add(capture);

      const { cookie, csrfToken } = await loginAs('officer');

      const cases = [
        {
          err: Object.assign(new Error(`Timeout with ${fakeKey}`), { code: 'ETIMEDOUT' }),
          expectedStatus: 504,
          expectedCode: 'AI_TIMEOUT',
        },
        {
          err: Object.assign(new Error(`Quota exceeded for ${fakeKey}`), { status: 429 }),
          expectedStatus: 429,
          expectedCode: 'AI_PROVIDER_QUOTA',
        },
        {
          err: Object.assign(new Error(`Invalid API key ${fakeKey}`), { status: 401 }),
          expectedStatus: 503,
          expectedCode: 'AI_DISABLED',
        },
        {
          err: Object.assign(new Error(`Upstream 500 error ${fakeKey}`), { status: 500 }),
          expectedStatus: 502,
          expectedCode: 'AI_PROVIDER_ERROR',
        },
        {
          err: new SyntaxError(`Unexpected token in JSON near ${fakeKey}`),
          expectedStatus: 422,
          expectedCode: 'AI_BAD_RESPONSE',
        },
      ];

      for (const c of cases) {
        providerModule.setProviderForTest({
          async suggestViolation() {
            throw c.err;
          },
        });

        const res = await request(app)
          .post('/api/ai/suggest-violation')
          .set('Cookie', cookie)
          .set('X-CSRF-Token', csrfToken)
          .send({ description: 'Speeding vehicle' });

        expect(res.status).toBe(c.expectedStatus);
        expect(res.body.error).toBe(c.expectedCode);
        expect(JSON.stringify(res.body)).not.toContain(fakeKey);
      }

      logger.remove(capture);
      expect(capture.logs.join('\n')).not.toContain(fakeKey);
    });
  });

  describe('Section 6: Accuracy Metrics & Feedback Loop', () => {
    test('computes acceptanceRate and avgConfidence accurately and handles zero-division', () => {
      const empty = aiService.computeMetricsFromRows([]);
      expect(empty.suggest.total).toBe(0);
      expect(empty.suggest.acceptanceRate).toBe('0.00');
      expect(empty.suggest.avgConfidence).toBe('0.00');

      const fixed = aiService.computeMetricsFromRows([
        { type: 'suggest', outcome: 'accepted', confidence: 0.9 },
        { type: 'suggest', outcome: 'accepted', confidence: 0.8 },
        { type: 'suggest', outcome: 'rejected', confidence: 0.7 },
        { type: 'suggest', outcome: 'edited', confidence: 0.8 },
      ]);

      expect(fixed.suggest.total).toBe(4);
      expect(fixed.suggest.accepted).toBe(2);
      expect(fixed.suggest.rejected).toBe(1);
      expect(fixed.suggest.edited).toBe(1);
      expect(fixed.suggest.acceptanceRate).toBe('50.00');
      expect(fixed.suggest.avgConfidence).toBe('0.80');
    });

    test('officer receives 403 on GET /api/ai/metrics, admin receives 200', async () => {
      const off = await loginAs('officer');
      const offRes = await request(app).get('/api/ai/metrics').set('Cookie', off.cookie);
      expect(offRes.status).toBe(403);

      const adm = await loginAs('admin');
      jest
        .spyOn(db.pool, 'query')
        .mockResolvedValueOnce([[{ type: 'suggest', outcome: 'accepted', confidence: 0.92 }]]);
      const admRes = await request(app).get('/api/ai/metrics').set('Cookie', adm.cookie);
      expect(admRes.status).toBe(200);
      expect(admRes.body.suggest.accepted).toBe(1);
      expect(admRes.body.suggest.acceptanceRate).toBe('100.00');
    });
  });

  describe('Section 7 & 8: Seeded Anomaly Detection & Period Filter', () => {
    test('seeded dataset has >=100 vehicles, >=150 challans/violations, and triggers all anomaly rules', async () => {
      const vehicles = [];
      const violations = [];
      const challans = [];
      const auditLogs = [];
      const aiEvents = [];
      const officers = [
        { id: 1, username: 'admin', name: 'Chief Controller Sharma', zone: 'Headquarters' },
        { id: 2, username: 'officer_rajesh', name: 'Rajesh Kumar', zone: 'North Zone' },
        { id: 3, username: 'officer_priya', name: 'Priya Singh', zone: 'South Zone' },
        { id: 4, username: 'officer_amit', name: 'Amit Verma', zone: 'Central Zone' },
        { id: 5, username: 'officer_neha', name: 'Neha Gupta', zone: 'East Zone' },
        { id: 6, username: 'officer_vikram', name: 'Vikram Deshmukh', zone: 'West Zone' },
      ];

      let nextVid = 1;
      let nextViolId = 1;
      let nextChallanId = 1;

      const mockConn = {
        async query(sql, params = []) {
          if (sql.includes('SELECT COUNT(*) AS count FROM admins')) {
            return [[{ count: 0 }]];
          }
          if (sql.includes('FROM admins ORDER BY id')) {
            return [officers];
          }
          if (sql.startsWith('INSERT INTO vehicles')) {
            vehicles.push({ id: nextVid++, plate_no: params[0] });
            return [{ insertId: nextVid - 1 }];
          }
          if (sql.includes('SELECT id, plate_no FROM vehicles')) {
            return [vehicles];
          }
          if (sql.startsWith('INSERT INTO violations')) {
            const vid = nextViolId++;
            violations.push({
              id: vid,
              vehicle_id: params[0],
              violation_type: params[1],
              location: params[2],
              officer_id: params[3],
              officer_name: params[4],
              created_at: params[6],
            });
            return [{ insertId: vid }];
          }
          if (sql.startsWith('INSERT INTO challans')) {
            const chId = nextChallanId++;
            const viol = violations.find((v) => v.id === params[1]);
            const off = officers.find((o) => o.id === viol?.officer_id);
            challans.push({
              id: chId,
              challan_no: params[0],
              violation_id: params[1],
              vehicle_id: params[2],
              total_amount: params[3],
              status: params[4],
              issued_at: params[5],
              officer_id: viol?.officer_id,
              officer_name: viol?.officer_name,
              zone: off?.zone || 'Unknown',
            });
            return [{ insertId: chId }];
          }
          if (sql.startsWith('INSERT INTO audit_log')) {
            auditLogs.push(params);
            return [{ insertId: auditLogs.length }];
          }
          if (sql.startsWith('INSERT INTO ai_events')) {
            aiEvents.push(params);
            return [{ insertId: aiEvents.length }];
          }
          return [[]];
        },
      };

      await seedData(mockConn);
      expect(vehicles.length).toBeGreaterThanOrEqual(100);
      expect(violations.length).toBeGreaterThanOrEqual(150);
      expect(challans.length).toBeGreaterThanOrEqual(150);
      expect(auditLogs.length).toBeGreaterThanOrEqual(5);
      expect(aiEvents.length).toBeGreaterThanOrEqual(5);

      const result = analyzeAnomalies({ vehicles, violations, officers, challans });

      const types = new Set(result.flags.map((f) => f.type));
      expect(result.flags.length).toBeGreaterThanOrEqual(4);
      expect(types.has('vehicle_spike_24h')).toBe(true);
      expect(types.has('vehicle_spike_7d')).toBe(true);
      expect(types.has('officer_outlier')).toBe(true);
      expect(types.has('unpaid_concentration')).toBe(true);
      expect(types.has('high_severity_unpaid')).toBe(true);
      for (const flag of result.flags) {
        expect(flag.explanation).toContain(
          'Review recommended. This is a statistical signal, not a finding of wrongdoing.'
        );
      }
    });

    test('GET /api/ai/insights validates days parameter (7, 30, 90)', async () => {
      const adm = await loginAs('admin');
      const badRes = await request(app).get('/api/ai/insights?days=15').set('Cookie', adm.cookie);
      expect(badRes.status).toBe(400);

      jest.spyOn(db.pool, 'query').mockResolvedValue([[]]);
      const okRes = await request(app).get('/api/ai/insights?days=90').set('Cookie', adm.cookie);
      expect(okRes.status).toBe(200);
      expect(okRes.body.days).toBe(90);
    });
  });

  describe('Section 9: Privacy Check', () => {
    test('summary prompt contains only aggregated numbers and categories, never personal fields or plates', async () => {
      const adm = await loginAs('admin');
      let capturedAggregates = null;
      providerModule.setProviderForTest({
        async summarizeDashboard(agg) {
          capturedAggregates = agg;
          return { summary: 'Aggregate summary.' };
        },
      });

      jest
        .spyOn(db.pool, 'query')
        .mockResolvedValueOnce([
          [
            {
              totalVehicles: 6,
              totalViolations: 7,
              paidChallans: 5,
              unpaidChallans: 2,
              revenueCollected: 9000,
            },
          ],
        ])
        .mockResolvedValueOnce([[{ type: 'Signal Jump', count: 3 }]])
        .mockResolvedValueOnce([[{ zone: 'North Zone', count: 4 }]]);

      const res = await request(app).get('/api/ai/summary').set('Cookie', adm.cookie);
      expect(res.status).toBe(200);
      const serialized = JSON.stringify(capturedAggregates);
      expect(serialized).not.toMatch(/Ramesh|9876543210|1234567890123|KA-01-AB-1234/i);
      expect(capturedAggregates.totalVehicles).toBe(6);
      expect(capturedAggregates.topViolations[0].type).toBe('Signal Jump');
    });
  });
});
