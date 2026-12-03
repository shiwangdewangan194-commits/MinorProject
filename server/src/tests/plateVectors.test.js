const plateVectors = require('../../../shared/plate-vectors.json');
const { normalisePlate } = require('../utils/plate');

describe('Shared Plate Normalisation Test Vectors', () => {
  test('Evaluates all shared test vectors identically', () => {
    for (const vector of plateVectors) {
      const result = normalisePlate(vector.input);
      expect(result.valid).toBe(vector.expectedValid);
      if (vector.expectedValid) {
        expect(result.plate).toBe(vector.expectedPlate);
      }
    }
  });
});
