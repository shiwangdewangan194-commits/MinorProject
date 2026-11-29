/**
 * Client mirror of vehicle plate validation and formatting.
 * Validates against ^[A-Z]{2}-?\d{2}-?[A-Z]{1,3}-?\d{4}$
 * Must produce 100% identical outputs as server/src/utils/plate.js
 */
export function normalisePlate(rawPlate) {
  if (typeof rawPlate !== 'string') {
    return { valid: false, plate: '', formatted: '', error: 'Plate number must be a string' };
  }

  const cleaned = rawPlate.trim().toUpperCase().replace(/\s+/g, '');
  const match = cleaned.match(/^([A-Z]{2})-?(\d{2})-?([A-Z]{1,3})-?(\d{4})$/);

  if (!match) {
    return {
      valid: false,
      plate: cleaned,
      formatted: cleaned,
      error: 'Invalid plate format. Expected format: XX-00-XX-0000 (e.g. KA-01-AB-1234)',
    };
  }

  const [, state, rto, series, number] = match;
  const formatted = `${state}-${rto}-${series}-${number}`;
  return { valid: true, plate: formatted, formatted, error: null };
}

/**
 * Backward compatibility alias
 */
export function validateAndFormatPlate(rawPlate) {
  return normalisePlate(rawPlate);
}

/**
 * Clean plate input as the user types
 */
export function maskPlateInput(val) {
  if (!val) return '';
  return val.toUpperCase().replace(/[^A-Z0-9-]/g, '');
}
