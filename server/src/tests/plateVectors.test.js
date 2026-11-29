const { normalisePlate } = require('../utils/plate');
const plateVectors = require('../utils/plate-vectors.json');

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
