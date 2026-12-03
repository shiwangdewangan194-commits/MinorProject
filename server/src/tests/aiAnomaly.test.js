const {
  detectVehicleSpikes,
  detectOfficerOutliers,
  detectUnpaidConcentration,
  analyzeAnomalies,
} = require('../ai/anomaly');

describe('Statistical Anomaly Detection (Feature C)', () => {
  const now = new Date('2026-11-30T12:00:00Z');

  describe('Rule 1: Vehicle Spike', () => {
    it('flags a vehicle with 3 or more violations in the last 24 hours', () => {
      const vehicles = [{ id: 1, plate_no: 'KA-01-AB-1234' }];
      const violations = [
        { id: 1, vehicle_id: 1, created_at: '2026-11-30T10:00:00Z' },
        { id: 2, vehicle_id: 1, created_at: '2026-11-30T08:00:00Z' },
        { id: 3, vehicle_id: 1, created_at: '2026-11-29T18:00:00Z' },
      ];

      const { flags, notes } = detectVehicleSpikes(vehicles, violations, now);
      expect(flags.length).toBe(1);
      expect(flags[0].type).toBe('vehicle_spike_24h');
      expect(flags[0].severity).toBe('medium');
      expect(flags[0].entity.label).toBe('KA-01-AB-1234');
      expect(flags[0].explanation).toMatch(/review recommended/i);
      expect(notes.some((n) => n.includes('requires at least 10 vehicles'))).toBe(true);
    });

    it('flags 7-day spike > 3 standard deviations when fleet has >= 10 vehicles', () => {
      const vehicles = Array.from({ length: 12 }, (_, i) => ({
        id: i + 1,
        plate_no: `KA-01-AB-100${i}`,
      }));

      // 11 vehicles with 1 violation each, 1 vehicle (id=12) with 10 violations in last 7 days
      const violations = [];
      for (let i = 1; i <= 11; i++) {
        violations.push({ id: i, vehicle_id: i, created_at: '2026-11-27T10:00:00Z' });
      }
      for (let j = 0; j < 10; j++) {
        violations.push({
          id: 100 + j,
          vehicle_id: 12,
          created_at: `2026-11-2${5 + (j % 4)}T10:00:00Z`,
        });
      }

      const { flags } = detectVehicleSpikes(vehicles, violations, now);
      const spike7d = flags.find((f) => f.type === 'vehicle_spike_7d');
      expect(spike7d).toBeDefined();
      expect(spike7d.entity.id).toBe(12);
      expect(spike7d.numbers.violationsLast7d).toBe(10);
      expect(spike7d.explanation).toMatch(/review recommended/i);
    });

    it('returns no flags for clean fleet data', () => {
      const vehicles = Array.from({ length: 10 }, (_, i) => ({
        id: i + 1,
        plate_no: `MH-02-CD-200${i}`,
      }));
      const violations = vehicles.map((v, idx) => ({
        id: idx + 1,
        vehicle_id: v.id,
        created_at: '2026-11-26T10:00:00Z',
      }));

      const { flags } = detectVehicleSpikes(vehicles, violations, now);
      expect(flags).toEqual([]);
    });
  });

  describe('Rule 2: Officer Daily Outlier', () => {
    it('returns insufficient data note when officer has fewer than 14 active days', () => {
      const officers = [{ id: 2, name: 'Rajesh Kumar', username: 'officer_rajesh' }];
      const challans = [
        { id: 1, officer_id: 2, issued_at: '2026-11-29T10:00:00Z' },
        { id: 2, officer_id: 2, issued_at: '2026-11-28T10:00:00Z' },
      ];

      const { flags, notes } = detectOfficerOutliers(officers, challans, now);
      expect(flags).toEqual([]);
      expect(notes.some((n) => n.toLowerCase().includes('insufficient data'))).toBe(true);
    });

    it('flags outlier day > 3 standard deviations above officer mean with >= 14 days', () => {
      const officers = [{ id: 2, name: 'Rajesh Kumar', username: 'officer_rajesh' }];
      const challans = [];
      let id = 1;

      // 15 days with 2 challans/day, plus 1 outlier day with 25 challans
      for (let d = 1; d <= 15; d++) {
        const dayStr = String(d).padStart(2, '0');
        for (let k = 0; k < 2; k++) {
          challans.push({
            id: id++,
            officer_id: 2,
            issued_at: `2026-11-${dayStr}T10:00:00Z`,
          });
        }
      }
      for (let k = 0; k < 25; k++) {
        challans.push({
          id: id++,
          officer_id: 2,
          issued_at: '2026-11-20T10:00:00Z',
        });
      }

      const { flags } = detectOfficerOutliers(officers, challans, now);
      expect(flags.length).toBe(1);
      expect(flags[0].type).toBe('officer_outlier');
      expect(flags[0].numbers.date).toBe('2026-11-20');
      expect(flags[0].numbers.challansOnDay).toBe(25);
      expect(flags[0].explanation).toMatch(/review recommended/i);
    });
  });

  describe('Rule 3: Unpaid Concentration', () => {
    it('flags a zone with > 50% unpaid challans when total >= 10', () => {
      const challans = [
        ...Array.from({ length: 8 }, (_, i) => ({
          id: i + 1,
          zone: 'North Zone',
          status: 'unpaid',
          total_amount: 1000,
        })),
        ...Array.from({ length: 4 }, (_, i) => ({
          id: i + 100,
          zone: 'North Zone',
          status: 'paid',
          total_amount: 1000,
        })),
        // South Zone has < 10 challans so should not be flagged
        ...Array.from({ length: 5 }, (_, i) => ({
          id: i + 200,
          zone: 'South Zone',
          status: 'unpaid',
          total_amount: 1000,
        })),
      ];

      const { flags } = detectUnpaidConcentration(challans);
      expect(flags.length).toBe(1);
      expect(flags[0].type).toBe('unpaid_concentration');
      expect(flags[0].entity.label).toBe('North Zone');
      expect(flags[0].numbers.unpaidPercent).toBe(66.7);
      expect(flags[0].explanation).toMatch(/review recommended/i);
    });

    it('combines all rules cleanly via analyzeAnomalies', () => {
      const result = analyzeAnomalies({
        vehicles: [{ id: 1, plate_no: 'KA-01-AB-1234' }],
        violations: [],
        officers: [{ id: 2, name: 'Rajesh Kumar' }],
        challans: [],
        now,
      });

      expect(result.generatedAt).toBe(now.toISOString());
      expect(result.flags).toEqual([]);
      expect(result.notes.length).toBeGreaterThan(0);
    });
  });
});
