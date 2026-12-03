const { normalisePlate } = require('../utils/plate');
const { formatINR } = require('../utils/money');
const { generateChallanNo } = require('../utils/challanNo');
const { getFineForViolation } = require('../config/fines');

describe('Utility Functions', () => {
  describe('Plate Normalisation (Rule 2)', () => {
    test('normalises standard plates with hyphens or spaces to XX-00-XX-0000', () => {
      const p1 = normalisePlate('ka 01 ab 1234');
      expect(p1.valid).toBe(true);
      expect(p1.plate).toBe('KA-01-AB-1234');

      const p2 = normalisePlate('MH02CD5678');
      expect(p2.valid).toBe(true);
      expect(p2.plate).toBe('MH-02-CD-5678');

      const p3 = normalisePlate('DL-03-A-9012');
      expect(p3.valid).toBe(true);
      expect(p3.plate).toBe('DL-03-A-9012');
    });

    test('rejects invalid plate format with a descriptive field error (no 500)', () => {
      const res = normalisePlate('abc');
      expect(res.valid).toBe(false);
      expect(res.error).toMatch(/Invalid plate format/i);
    });

    test('rejects non-string input safely', () => {
      const res = normalisePlate(null);
      expect(res.valid).toBe(false);
    });
  });

  describe('Money Formatter (Rule 12)', () => {
    test('formats Indian rupee numbers with ₹ and Indian grouping', () => {
      const f1 = formatINR(9000);
      expect(f1).toMatch(/₹\s?9,000/);

      const f2 = formatINR(100000);
      expect(f2).toMatch(/₹\s?1,00,000/);

      const f3 = formatINR(0);
      expect(f3).toMatch(/₹\s?0/);
    });
  });

  describe('Challan Number Generator (Rule 9)', () => {
    test('generates CHL-YYYYMMDDHHMMSS-NNN format', () => {
      const fixedDate = new Date('2026-07-09T13:16:00.000Z'); // 18:46 in IST
      const chl = generateChallanNo(7, fixedDate);
      expect(chl).toMatch(/^CHL-\d{14}-007$/);
    });
  });

  describe('Fines Configuration (Rule 1)', () => {
    test('returns exact 6 server-defined fines', () => {
      expect(getFineForViolation('Over Speeding')).toBe(1500);
      expect(getFineForViolation('No Seatbelt')).toBe(800);
      expect(getFineForViolation('Drunk Driving')).toBe(5000);
      expect(getFineForViolation('Wrong Parking')).toBe(300);
      expect(getFineForViolation('Signal Jump')).toBe(1000);
      expect(getFineForViolation('No Helmet')).toBe(500);
      expect(getFineForViolation('Nonexistent Violation')).toBeNull();
    });
  });
});
