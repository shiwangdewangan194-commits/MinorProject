const bcrypt = require('bcryptjs');
const db = require('../config/db');
const finesConfig = require('../config/fines');
const AuthService = require('../services/authService');
const VehicleService = require('../services/vehicleService');
const OfficerService = require('../services/officerService');
const FinesService = require('../services/finesService');
const StatsService = require('../services/statsService');
const ChallanService = require('../services/challanService');
const AuditService = require('../services/auditService');
const VehicleRepository = require('../repositories/vehicleRepo');
const OfficerRepository = require('../repositories/officerRepo');
const FinesRepository = require('../repositories/finesRepo');
const StatsRepository = require('../repositories/statsRepo');
const ChallanRepository = require('../repositories/challanRepo');

describe('Service Layer Business Logic & Edge Case Coverage', () => {
  const actor = { id: 1, username: 'admin', name: 'Chief Controller Sharma', role: 'admin' };

  beforeEach(() => {
    jest.spyOn(AuditService, 'logAction').mockResolvedValue();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('AuthService', () => {
    test('performs dummy bcrypt compare when username does not exist', async () => {
      jest.spyOn(db, 'getDbStatus').mockReturnValue(true);
      jest.spyOn(OfficerRepository, 'findAuthByUsername').mockResolvedValueOnce(null);
      const compareSpy = jest.spyOn(bcrypt, 'compare');

      await expect(
        AuthService.authenticate({ username: 'missing_user', password: 'secret', role: 'officer' })
      ).rejects.toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });

      expect(compareSpy).toHaveBeenCalledWith('secret', AuthService.DUMMY_PASSWORD_HASH);
    });

    test('allows degraded demo login in non-production and blocks it in production', async () => {
      const prevEnv = process.env.NODE_ENV;
      jest.spyOn(db, 'getDbStatus').mockReturnValue(false);
      jest.spyOn(db, 'checkDbConnection').mockResolvedValue(false);

      try {
        process.env.NODE_ENV = 'development';
        const degraded = await AuthService.authenticate({
          username: 'admin',
          password: 'admin123',
          role: 'admin',
        });
        expect(degraded.degradedMode).toBe(true);
        expect(degraded.user.username).toBe('admin');

        await expect(
          AuthService.authenticate({
            username: 'admin',
            password: 'wrong',
            role: 'admin',
          })
        ).rejects.toMatchObject({ status: 503, code: 'DB_UNAVAILABLE' });

        process.env.NODE_ENV = 'production';
        await expect(
          AuthService.authenticate({
            username: 'admin',
            password: 'admin123',
            role: 'admin',
          })
        ).rejects.toMatchObject({ status: 503, code: 'DB_UNAVAILABLE' });
      } finally {
        process.env.NODE_ENV = prevEnv;
      }
    });
  });

  describe('VehicleService', () => {
    test('listVehicles hides archived vehicles for non-admin roles', async () => {
      const findSpy = jest
        .spyOn(VehicleRepository, 'findPaginated')
        .mockResolvedValue({ items: [{ id: 1 }], total: 1 });

      await VehicleService.listVehicles({ includeArchived: true, userRole: 'officer' });
      expect(findSpy).toHaveBeenCalledWith(expect.objectContaining({ includeArchived: false }));

      await VehicleService.listVehicles({ includeArchived: 'true', userRole: 'admin' });
      expect(findSpy).toHaveBeenCalledWith(expect.objectContaining({ includeArchived: true }));
    });

    test('getVehicleById(required: true) throws 404 when absent and getVehicleByPlate normalises', async () => {
      jest.spyOn(VehicleRepository, 'findById').mockResolvedValueOnce(null);
      await expect(VehicleService.getVehicleById(99, { required: true })).rejects.toMatchObject({
        status: 404,
      });

      const plateSpy = jest.spyOn(VehicleRepository, 'findByPlate').mockResolvedValue(null);
      await VehicleService.getVehicleByPlate('mh-12 ab 1234');
      expect(plateSpy).toHaveBeenCalledWith('MH-12-AB-1234', false);
      await VehicleService.getVehicleByPlate('bad_plate', true);
      expect(plateSpy).toHaveBeenCalledWith('BAD_PLATE', true);
    });

    test('createVehicle normalises inputs, audits, and maps ER_DUP_ENTRY', async () => {
      jest.spyOn(VehicleRepository, 'create').mockResolvedValueOnce(11);
      jest.spyOn(VehicleRepository, 'findById').mockResolvedValueOnce({
        id: 11,
        plate_no: 'MH-12-AB-1234',
        vehicle_type: 'Car',
      });

      const created = await VehicleService.createVehicle(
        {
          plate_no: 'mh-12 ab 1234',
          owner_name: 'Asha Patil',
          owner_cnic: '1234-5678-9012',
          owner_phone: '9876543210',
          vehicle_type: 'Car',
          vehicle_model: ' Swift ',
          vehicle_color: ' White ',
        },
        actor
      );
      expect(created.id).toBe(11);
      expect(AuditService.logAction).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'CREATE', entity: 'vehicle', entity_id: 11 })
      );

      jest.spyOn(VehicleRepository, 'create').mockRejectedValueOnce({ code: 'ER_DUP_ENTRY' });
      await expect(
        VehicleService.createVehicle({
          plate_no: 'MH12AB1234',
          owner_name: 'Asha Patil',
          owner_cnic: '1234-5678-9012',
          owner_phone: '9876543210',
          vehicle_type: 'Car',
        })
      ).rejects.toMatchObject({ status: 409, code: 'DUPLICATE_PLATE' });
    });

    test('updateVehicle handles not-found, violation plate-lock, duplicate entry, and success', async () => {
      jest.spyOn(VehicleRepository, 'findById').mockResolvedValueOnce(null);
      await expect(VehicleService.updateVehicle(1, {})).rejects.toMatchObject({ status: 404 });

      jest.spyOn(VehicleRepository, 'findById').mockResolvedValue({
        id: 2,
        plate_no: 'MH12AB1234',
      });
      jest.spyOn(VehicleRepository, 'countViolations').mockResolvedValueOnce(2);
      await expect(
        VehicleService.updateVehicle(2, {
          plate_no: 'MH12XY9999',
          owner_name: 'Owner',
          owner_cnic: '123456789012',
          owner_phone: '9876543210',
          vehicle_type: 'Car',
        })
      ).rejects.toMatchObject({ status: 409, code: 'PLATE_CHANGE_BLOCKED' });

      jest.spyOn(VehicleRepository, 'countViolations').mockResolvedValue(0);
      jest.spyOn(VehicleRepository, 'updateById').mockRejectedValueOnce({ code: 'ER_DUP_ENTRY' });
      await expect(
        VehicleService.updateVehicle(2, {
          plate_no: 'MH12AB1234',
          owner_name: 'Owner',
          owner_cnic: '123456789012',
          owner_phone: '9876543210',
          vehicle_type: 'Car',
        })
      ).rejects.toMatchObject({ status: 409, code: 'DUPLICATE_PLATE' });

      jest.spyOn(VehicleRepository, 'updateById').mockResolvedValueOnce();
      const updated = await VehicleService.updateVehicle(
        2,
        {
          plate_no: 'MH12AB1234',
          owner_name: 'Owner Updated',
          owner_cnic: '123456789012',
          owner_phone: '9876543210',
          vehicle_type: 'Car',
        },
        actor
      );
      expect(updated.id).toBe(2);
      expect(AuditService.logAction).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'UPDATE', entity: 'vehicle' })
      );
    });

    test('getVehicleHistory and deleteVehicle compute totals and enforce integrity checks', async () => {
      jest.spyOn(VehicleRepository, 'findById').mockResolvedValueOnce(null);
      await expect(VehicleService.getVehicleHistory(5)).rejects.toMatchObject({ status: 404 });

      jest.spyOn(VehicleRepository, 'findById').mockResolvedValue({
        id: 5,
        plate_no: 'MH12CD5678',
      });
      jest.spyOn(VehicleRepository, 'findHistoryViolations').mockResolvedValue([{ id: 1 }]);
      jest.spyOn(VehicleRepository, 'findHistoryChallans').mockResolvedValue([
        { id: 1, total_amount: '500', status: 'paid' },
        { id: 2, total_amount: '1000', status: 'unpaid' },
      ]);

      const history = await VehicleService.getVehicleHistory(5);
      expect(history.totals).toEqual({
        totalViolations: 1,
        totalFines: 1500,
        paidAmount: 500,
        pendingAmount: 1000,
        paidCount: 1,
        unpaidCount: 1,
      });

      jest.spyOn(VehicleRepository, 'countUnpaidChallans').mockResolvedValueOnce(0);
      jest.spyOn(VehicleRepository, 'countViolations').mockResolvedValueOnce(0);
      jest.spyOn(VehicleRepository, 'deleteById').mockResolvedValueOnce();
      const delRes = await VehicleService.deleteVehicle(5, actor);
      expect(delRes.success).toBe(true);

      jest.spyOn(VehicleRepository, 'countUnpaidChallans').mockResolvedValueOnce(0);
      jest.spyOn(VehicleRepository, 'countViolations').mockResolvedValueOnce(0);
      jest
        .spyOn(VehicleRepository, 'deleteById')
        .mockRejectedValueOnce({ code: 'ER_ROW_IS_REFERENCED_2' });
      await expect(VehicleService.deleteVehicle(5, actor)).rejects.toMatchObject({
        status: 409,
        code: 'VEHICLE_HAS_VIOLATIONS',
      });
    });
  });

  describe('OfficerService', () => {
    test('listOfficers, createOfficer, updateOfficerZone, deleteOfficer, and resetDemoData', async () => {
      jest
        .spyOn(OfficerRepository, 'findAllWithViolationCounts')
        .mockResolvedValue([
          { id: 1, name: 'Admin', violations_count: '4', total_collected: '2500.50' },
        ]);
      const officers = await OfficerService.listOfficers();
      expect(officers[0].violations_count).toBe(4);
      expect(officers[0].total_collected).toBe(2500.5);

      await expect(OfficerService.createOfficer({ username: 'a' })).rejects.toMatchObject({
        status: 400,
        code: 'MISSING_FIELDS',
      });

      const hashSpy = jest.spyOn(bcrypt, 'hash').mockResolvedValueOnce('$2a$12$hashed');
      jest.spyOn(OfficerRepository, 'create').mockResolvedValueOnce(9);
      jest.spyOn(OfficerRepository, 'findPublicById').mockResolvedValue({
        id: 9,
        username: 'officer_new',
        name: 'New Officer',
        role: 'officer',
        zone: 'East',
      });

      const created = await OfficerService.createOfficer(
        {
          username: 'officer_new',
          password: 'Password123!',
          name: 'New Officer',
          badge_no: 'off-109',
          zone: 'East',
        },
        actor
      );
      expect(created.id).toBe(9);
      expect(hashSpy.mock.calls[0][1]).toBeGreaterThanOrEqual(12);

      jest.spyOn(OfficerRepository, 'create').mockRejectedValueOnce({ code: 'ER_DUP_ENTRY' });
      await expect(
        OfficerService.createOfficer({
          username: 'dup',
          password: 'Password123!',
          name: 'Dup',
        })
      ).rejects.toMatchObject({ status: 409, code: 'DUPLICATE_OFFICER' });

      jest.spyOn(OfficerRepository, 'findPublicById').mockResolvedValueOnce(null);
      await expect(OfficerService.updateOfficerZone(99, 'West')).rejects.toMatchObject({
        status: 404,
      });

      jest.spyOn(OfficerRepository, 'updateZone').mockResolvedValueOnce();
      const updated = await OfficerService.updateOfficerZone(9, 'South Zone', actor);
      expect(updated.id).toBe(9);

      await expect(OfficerService.deleteOfficer(1, 1)).rejects.toMatchObject({
        status: 400,
        code: 'CANNOT_DELETE_SELF',
      });
      jest.spyOn(OfficerRepository, 'findPublicById').mockResolvedValueOnce(null);
      await expect(OfficerService.deleteOfficer(88, 1)).rejects.toMatchObject({ status: 404 });

      jest.spyOn(OfficerRepository, 'countViolations').mockResolvedValueOnce(3);
      await expect(OfficerService.deleteOfficer(9, 1)).rejects.toMatchObject({
        status: 409,
        code: 'OFFICER_HAS_VIOLATIONS',
      });

      jest.spyOn(OfficerRepository, 'countViolations').mockResolvedValueOnce(0);
      jest.spyOn(OfficerRepository, 'deleteById').mockResolvedValueOnce();
      const delRes = await OfficerService.deleteOfficer(9, 1, actor);
      expect(delRes.success).toBe(true);

      await expect(OfficerService.resetDemoData('NOPE')).rejects.toMatchObject({ status: 400 });
      jest.spyOn(db, 'withTransaction').mockImplementationOnce(async (cb) => cb({}));
      const resetRepoSpy = jest
        .spyOn(OfficerRepository, 'resetDemoDatasetInTransaction')
        .mockResolvedValueOnce();
      const resetRes = await OfficerService.resetDemoData('RESET', actor);
      expect(resetRepoSpy).toHaveBeenCalledTimes(1);
      expect(resetRes.success).toBe(true);
    });
  });

  describe('FinesService', () => {
    test('listFines falls back cleanly when DB fails, and updateFine validates and reloads cache', async () => {
      jest
        .spyOn(FinesRepository, 'findAll')
        .mockResolvedValueOnce([{ violation_type: 'No Helmet', amount: '500', is_active: 1 }]);
      const list = await FinesService.listFines();
      expect(list[0]).toEqual({ violation_type: 'No Helmet', amount: 500, is_active: true });

      jest.spyOn(FinesRepository, 'findAll').mockRejectedValueOnce(new Error('DB down'));
      const fallback = await FinesService.listFines();
      expect(Array.isArray(fallback)).toBe(true);
      expect(fallback.length).toBeGreaterThan(0);

      await expect(FinesService.updateFine('', { amount: 500 })).rejects.toMatchObject({
        status: 400,
      });

      jest.spyOn(FinesRepository, 'findByType').mockResolvedValueOnce(null);
      await expect(FinesService.updateFine('Unknown', { amount: 500 })).rejects.toMatchObject({
        status: 404,
      });

      jest
        .spyOn(FinesRepository, 'findByType')
        .mockResolvedValueOnce({ violation_type: 'No Helmet', amount: 500, is_active: 1 })
        .mockResolvedValueOnce({ violation_type: 'No Helmet', amount: 750, is_active: 1 });
      jest.spyOn(FinesRepository, 'updateByType').mockResolvedValueOnce();
      const reloadQuerySpy = jest
        .spyOn(db.pool, 'query')
        .mockResolvedValueOnce([[{ violation_type: 'No Helmet', amount: 750, is_active: 1 }]]);

      const updated = await FinesService.updateFine(
        'No Helmet',
        { amount: 750, is_active: true },
        actor
      );
      expect(updated.amount).toBe(750);
      expect(updated.is_active).toBe(true);
      expect(reloadQuerySpy).toHaveBeenCalled();

      // Restore cached default fine map so subsequent suites remain unaffected
      jest
        .spyOn(db.pool, 'query')
        .mockResolvedValueOnce([[{ violation_type: 'No Helmet', amount: 500, is_active: 1 }]]);
      await finesConfig.reloadFines(db.pool);
    });
  });

  describe('StatsService & ChallanService', () => {
    test('StatsService builds dashboard, reports summary, and CSV exports safely', async () => {
      jest.spyOn(StatsRepository, 'getDashboardKpis').mockResolvedValueOnce({
        totalVehicles: '10',
        totalViolations: '20',
        revenueCollected: '5000',
        pendingDues: '2000',
        unpaidCount: '4',
      });
      jest.spyOn(StatsRepository, 'getDashboardTrends').mockResolvedValueOnce({
        violationsThisWeek: '5',
        violationsLastWeek: '3',
        revenueThisWeek: '1500',
        revenueLastWeek: '900',
      });
      jest.spyOn(StatsRepository, 'getRecentViolations').mockResolvedValueOnce([]);
      jest.spyOn(StatsRepository, 'getRecentActivity').mockResolvedValueOnce([]);

      const dash = await StatsService.getDashboardStats();
      expect(dash.totalVehicles).toBe(10);
      expect(dash.trend.revenueThisWeek).toBe(1500);

      jest.spyOn(StatsRepository, 'getRevenueByStatus').mockResolvedValueOnce([
        { status: 'paid', total: '3000', count: '3' },
        { status: 'unpaid', total: '1500', count: '2' },
      ]);
      jest
        .spyOn(StatsRepository, 'getViolationsByType')
        .mockResolvedValueOnce([{ violation_type: 'No Helmet', count: '2', total_fine: '1000' }]);
      jest.spyOn(StatsRepository, 'getOfficerPerformance').mockResolvedValueOnce([
        {
          officer_id: 2,
          officer_name: 'Rajesh Kumar',
          badge_no: null,
          zone: null,
          violations_count: '2',
          total_fined: '1000',
          revenue_collected: '500',
        },
      ]);
      jest
        .spyOn(StatsRepository, 'getDailyTrend')
        .mockResolvedValueOnce([
          { date: '2026-11-01', revenue: '500', pending: '0', challans_count: '1' },
        ]);

      const report = await StatsService.getReportsSummary({
        from: '2026-11-01',
        to: '2026-11-30',
      });
      expect(report.revenue.totalChallans).toBe(5);
      expect(report.officerPerformance[0].badgeNo).toBe('N/A');

      jest.spyOn(StatsRepository, 'getExportViolations').mockResolvedValueOnce([
        {
          id: 1,
          plate_no: 'MH12AB1234',
          owner_name: '=CMD|calc',
          vehicle_type: 'Car',
          violation_type: 'Over Speeding',
          location: 'Bypass',
          fine_amount: 1000,
          officer_name: 'Rajesh Kumar',
          created_at: '2026-11-01T10:00:00Z',
        },
      ]);
      const vCsv = await StatsService.exportCsv({
        type: 'violations',
        from: '2026-11-01',
        to: '2026-11-30',
      });
      expect(vCsv.startsWith('\uFEFF')).toBe(true);
      expect(vCsv).toContain("'=CMD|calc");

      jest.spyOn(StatsRepository, 'getExportVehicles').mockResolvedValueOnce([
        {
          id: 2,
          plate_no: 'MH12CD5678',
          owner_name: 'Priya',
          owner_phone: '9876543210',
          vehicle_type: 'Bike',
          vehicle_model: null,
          vehicle_color: null,
          archived_at: null,
          created_at: null,
        },
      ]);
      const vehCsv = await StatsService.exportCsv({ type: 'vehicles' });
      expect(vehCsv).toContain('"ACTIVE"');

      await expect(StatsService.exportCsv({ type: 'invalid_type' })).rejects.toMatchObject({
        status: 400,
        code: 'INVALID_TYPE',
      });
    });

    test('ChallanService lists paginated challans, validates IDs, and handles partial bulk pay', async () => {
      jest.spyOn(ChallanRepository, 'findPaginated').mockResolvedValueOnce({
        items: [{ id: 1, challan_no: 'CH-1' }],
        total: 1,
      });
      jest.spyOn(ChallanRepository, 'getStatusCounts').mockResolvedValueOnce({
        total_all: '10',
        total_paid: '6',
        total_unpaid: '4',
        total_overdue: '2',
      });

      const challans = await ChallanService.listChallans({ page: 1, pageSize: 10 });
      expect(challans.counts.overdue).toBe(2);

      jest.spyOn(ChallanRepository, 'findDetailedById').mockResolvedValueOnce(null);
      await expect(ChallanService.getChallanById(999, { required: true })).rejects.toMatchObject({
        status: 404,
      });

      jest.spyOn(ChallanRepository, 'markPaidIfUnpaid').mockResolvedValueOnce(0);
      jest.spyOn(ChallanRepository, 'findStatusById').mockResolvedValueOnce(null);
      await expect(ChallanService.payChallan(999)).rejects.toMatchObject({ status: 404 });

      await expect(ChallanService.bulkPayChallans([])).rejects.toMatchObject({ status: 400 });
      await expect(
        ChallanService.bulkPayChallans(Array.from({ length: 51 }, (_, i) => i + 1))
      ).rejects.toMatchObject({ status: 400, code: 'LIMIT_EXCEEDED' });

      jest.spyOn(ChallanRepository, 'markPaidIfUnpaid').mockResolvedValueOnce(1);
      jest.spyOn(ChallanRepository, 'findDetailedById').mockResolvedValueOnce({
        id: 1,
        challan_no: 'CH-1',
        plate_no: 'MH12AB1234',
        total_amount: 500,
      });
      const bulk = await ChallanService.bulkPayChallans(['bad', 1], actor);
      expect(bulk.succeeded).toHaveLength(1);
      expect(bulk.failed).toEqual([expect.objectContaining({ id: 'bad', error: 'INVALID_ID' })]);
    });
  });
});
