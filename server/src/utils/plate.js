/**
 * Normalises and validates vehicle plate number.
 * Accepts: XX00XX0000, XX-00-XX-0000, xx 00 xx 0000 with 1-3 series letters.
 * Stored format: XX-00-XX-0000
 */
function normalisePlate(rawPlate) {
  if (typeof rawPlate !== 'string') {
    return { valid: false, plate: '', error: 'Plate number must be a string' };
  }

  const cleaned = rawPlate.trim().toUpperCase().replace(/\s+/g, '');
  const match = cleaned.match(/^([A-Z]{2})-?(\d{2})-?([A-Z]{1,3})-?(\d{4})$/);

  if (!match) {
    return {
      valid: false,
      plate: cleaned,
      error: 'Invalid plate format. Expected format: XX-00-XX-0000 (e.g. KA-01-AB-1234)',
    };
  }

  const [, state, rto, series, number] = match;
  const formatted = `${state}-${rto}-${series}-${number}`;
  return { valid: true, plate: formatted, error: null };
}

module.exports = {
  normalisePlate,
};
