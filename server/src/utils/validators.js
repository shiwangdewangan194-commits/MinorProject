const { normalisePlate } = require('./plate');

/**
 * Validates and normalises an Indian vehicle plate number.
 * Throws a formatted 400 error if invalid.
 */
function validateVehiclePlate(rawPlate) {
  const norm = normalisePlate(rawPlate);
  if (!norm.valid) {
    const err = new Error(norm.error);
    err.status = 400;
    err.code = 'INVALID_PLATE';
    throw err;
  }
  return norm.plate;
}

/**
 * Validates an Indian 10-digit mobile number starting with 6-9.
 * Returns sanitized 10 digits or throws a 400 error.
 */
function validateOwnerPhone(rawPhone) {
  const cleanPhone = String(rawPhone || '').trim().replace(/\D/g, '');
  if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
    const err = new Error('Phone number must be exactly 10 digits starting with 6-9');
    err.status = 400;
    err.code = 'INVALID_PHONE';
    throw err;
  }
  return cleanPhone;
}

/**
 * Validates an optional National ID / CNIC (6-20 alphanumeric characters).
 * Returns sanitized string or null. Throws 400 if non-empty and invalid.
 */
function validateOwnerCnic(rawCnic) {
  if (!rawCnic || !String(rawCnic).trim()) {
    return null;
  }
  const cleanCnic = String(rawCnic).trim().replace(/[-\s]/g, '');
  if (!/^[a-zA-Z0-9]{6,20}$/.test(cleanCnic)) {
    const err = new Error('National ID / CNIC must be 6-20 alphanumeric characters');
    err.status = 400;
    err.code = 'INVALID_CNIC';
    throw err;
  }
  return cleanCnic;
}

module.exports = {
  validateVehiclePlate,
  validateOwnerPhone,
  validateOwnerCnic,
};
