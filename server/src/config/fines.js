const logger = require('../utils/logger');

const DEFAULT_FALLBACK_FINES = {
  'Over Speeding': 1500,
  'No Seatbelt': 800,
  'Drunk Driving': 5000,
  'Wrong Parking': 300,
  'Signal Jump': 1000,
  'No Helmet': 500,
};

let cachedFines = { ...DEFAULT_FALLBACK_FINES };
let cachedFinesList = Object.entries(DEFAULT_FALLBACK_FINES).map(([type, amount], index) => ({
  id: index + 1,
  violation_type: type,
  amount,
  is_active: 1,
  updated_at: new Date().toISOString(),
  updated_by: 'system',
}));

/**
 * Reloads fines from database into the memory cache.
 */
async function reloadFines(pool) {
  if (!pool) return;
  try {
    const [rows] = await pool.query(
      'SELECT id, violation_type, amount, is_active, updated_at, updated_by FROM fines ORDER BY id'
    );
    if (rows && rows.length > 0) {
      cachedFinesList = rows;
      const newCache = {};
      for (const row of rows) {
        if (row.is_active) {
          newCache[row.violation_type] = Number(row.amount);
        }
      }
      cachedFines = newCache;
      logger.info(
        `Fines registry reloaded from database: ${Object.keys(cachedFines).length} active types`
      );
    }
  } catch (err) {
    logger.warn(`Could not reload fines from DB, using cache: ${err.message}`);
  }
}

/**
 * Returns the exact fine amount for a given violation type.
 * Returns null if the type is unknown or inactive.
 */
function getFineForViolation(violationType) {
  if (!violationType || typeof violationType !== 'string') {
    return null;
  }
  const trimmed = violationType.trim();
  if (!Object.prototype.hasOwnProperty.call(cachedFines, trimmed)) {
    return null;
  }
  return cachedFines[trimmed];
}

/**
 * Returns current fines list for API consumption.
 */
function getCachedFinesList() {
  return cachedFinesList;
}

/**
 * Fallback static reference for backward-compatibility.
 */
const FINES = new Proxy(DEFAULT_FALLBACK_FINES, {
  get(target, prop) {
    if (typeof prop === 'string' && Object.prototype.hasOwnProperty.call(cachedFines, prop)) {
      return cachedFines[prop];
    }
    return target[prop];
  },
  has(target, prop) {
    return Object.prototype.hasOwnProperty.call(cachedFines, prop);
  },
});

module.exports = {
  FINES,
  getFineForViolation,
  reloadFines,
  getCachedFinesList,
  DEFAULT_FALLBACK_FINES,
};
