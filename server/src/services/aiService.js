const sharp = require('sharp');
const db = require('../config/db');
const env = require('../config/env');
const AiRepository = require('../repositories/aiRepo');
const FinesService = require('./finesService');
const { getCachedFinesList } = require('../config/fines');
const { normalisePlate } = require('../utils/plate');
const AppError = require('../utils/appError');
const { AiError, getConfig } = require('../ai/provider');
const { analyzeAnomalies, computeVehicleRiskScore } = require('../ai/anomaly');
const logger = require('../utils/logger');

// In-memory caches & fallback usage counters (used if DB is temporarily unavailable)
const memoryMonthlyUsage = new Map();
let summaryCache = { data: null, expiresAt: 0 };

const INSIGHTS_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const SUMMARY_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour
const MAX_INPUT_PIXELS = 40_000_000; // 40 megapixels

const insightsCacheByDays = new Map();

function getCurrentMonthKey(date = new Date()) {
  return date.toISOString().slice(0, 7); // YYYY-MM
}

/**
 * Verify actual file signature (magic bytes) rather than trusting HTTP Content-Type.
 * Supports JPEG, PNG, and WebP.
 */
function detectImageMimeFromMagicBytes(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return null;
  }
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

/**
 * Rotate by EXIF orientation if present, enforce max pixel count (40 MP), and strip all EXIF/GPS/device metadata.
 */
async function stripExifAndNormalize(buffer, detectedMime) {
  try {
    const pipeline = sharp(buffer, { limitInputPixels: MAX_INPUT_PIXELS }).rotate();
    if (detectedMime === 'image/png') {
      return await pipeline.png().toBuffer();
    }
    if (detectedMime === 'image/webp') {
      return await pipeline.webp().toBuffer();
    }
    return await pipeline.jpeg({ quality: 88 }).toBuffer();
  } catch (err) {
    const msg = String(err?.message || '');
    if (/pixel limit|exceeds pixel limit/i.test(msg)) {
      throw new AiError(
        'IMAGE_DIMENSIONS_TOO_LARGE',
        'Image dimensions exceed the maximum allowed 40 megapixels.',
        413
      );
    }
    logger.warn('Failed to process image with sharp', { code: err.code || 'SHARP_ERR' });
    throw new AiError(
      'INVALID_IMAGE',
      'Unable to process image file. Please upload a valid JPEG, PNG, or WebP photo.',
      400
    );
  }
}

/**
 * Atomic per-user monthly request cap enforcement in ai_usage table (or synchronous memory counter).
 */
async function checkAndIncrementMonthlyUsage(userId) {
  const { monthlyLimit } = getConfig();
  const month = getCurrentMonthKey();

  if (monthlyLimit <= 0) {
    throw new AiError(
      'AI_MONTHLY_LIMIT',
      'Monthly AI request limit (0) reached for this account. Please enter details manually.',
      429
    );
  }

  if (!db.getDbStatus() || env.isTest) {
    const key = `${userId}:${month}`;
    const current = memoryMonthlyUsage.get(key) || 0;
    if (current >= monthlyLimit) {
      throw new AiError(
        'AI_MONTHLY_LIMIT',
        `Monthly AI request limit (${monthlyLimit}) reached for this account. Please enter details manually.`,
        429
      );
    }
    memoryMonthlyUsage.set(key, current + 1);
    return { used: current + 1, limit: monthlyLimit, month };
  }

  try {
    const affectedRows = await AiRepository.incrementMonthlyUsage({ userId, month, monthlyLimit });
    if (affectedRows === 0) {
      throw new AiError(
        'AI_MONTHLY_LIMIT',
        `Monthly AI request limit (${monthlyLimit}) reached for this account. Please enter details manually.`,
        429
      );
    }
    return { limit: monthlyLimit, month };
  } catch (err) {
    if (err instanceof AiError) throw err;
    logger.warn('Failed to persist ai_usage in DB; using memory fallback', { code: err.code });
    const key = `${userId}:${month}`;
    const current = memoryMonthlyUsage.get(key) || 0;
    if (current >= monthlyLimit) {
      throw new AiError(
        'AI_MONTHLY_LIMIT',
        `Monthly AI request limit (${monthlyLimit}) reached.`,
        429
      );
    }
    memoryMonthlyUsage.set(key, current + 1);
    return { used: current + 1, limit: monthlyLimit, month };
  }
}

/**
 * Record an AI event outcome without storing images, raw model text, or free-text descriptions.
 */
async function logAiEvent({ type, userId, outcome, confidence = null, suggestedType = null }) {
  if (!userId || !type || !outcome) return;
  if (!db.getDbStatus() || env.isTest) {
    return;
  }
  try {
    const confVal =
      typeof confidence === 'number' && !Number.isNaN(confidence)
        ? Number(confidence.toFixed(3))
        : null;
    const typeVal = suggestedType ? String(suggestedType).trim().slice(0, 80) : null;
    await AiRepository.insertEvent({
      type,
      userId,
      outcome,
      confidence: confVal,
      suggestedType: typeVal,
    });
  } catch (err) {
    logger.warn('Failed to insert ai_events row', { code: err.code });
  }
}

/**
 * Pure helper to compute per-feature AI accuracy metrics from event rows.
 */
function computeMetricsFromRows(rows = []) {
  const features = ['plate_read', 'suggest', 'summary', 'chat'];
  const metrics = {};

  for (const feat of features) {
    metrics[feat] = {
      total: 0,
      accepted: 0,
      rejected: 0,
      edited: 0,
      acceptanceRate: '0.00',
      avgConfidence: '0.00',
      _confSum: 0,
      _confCount: 0,
    };
  }

  for (const row of rows) {
    const bucket = metrics[row.type];
    if (!bucket) continue;
    bucket.total += 1;
    if (row.outcome === 'accepted') bucket.accepted += 1;
    else if (row.outcome === 'rejected' || row.outcome === 'ignored') bucket.rejected += 1;
    else if (row.outcome === 'edited') bucket.edited += 1;

    if (
      row.confidence !== null &&
      row.confidence !== undefined &&
      !Number.isNaN(Number(row.confidence))
    ) {
      bucket._confSum += Number(row.confidence);
      bucket._confCount += 1;
    }
  }

  for (const feat of features) {
    const b = metrics[feat];
    const decided = b.accepted + b.rejected + b.edited;
    b.acceptanceRate = decided > 0 ? ((b.accepted / decided) * 100).toFixed(2) : '0.00';
    b.avgConfidence = b._confCount > 0 ? (b._confSum / b._confCount).toFixed(2) : '0.00';
    delete b._confSum;
    delete b._confCount;
  }

  return metrics;
}

async function getAiMetrics() {
  const rows = await AiRepository.findMetricsEvents();
  return computeMetricsFromRows(rows);
}

/**
 * Fetch fleet/officer/challan data and run statistical anomaly detection (cached 5 min per period).
 */
async function getAnomalyInsights({ forceRefresh = false, days = 30 } = {}) {
  const periodDays = [7, 30, 90].includes(Number(days)) ? Number(days) : 30;
  const now = Date.now();
  const cachedEntry = insightsCacheByDays.get(periodDays);
  if (!forceRefresh && cachedEntry && cachedEntry.expiresAt > now) {
    return { ...cachedEntry.data, days: periodDays, cached: true };
  }

  const sourceData = await AiRepository.getAnomalySourceData(periodDays);
  const result = analyzeAnomalies(sourceData);
  insightsCacheByDays.set(periodDays, {
    data: result,
    expiresAt: now + INSIGHTS_CACHE_TTL_MS,
  });
  return { ...result, days: periodDays, cached: false };
}

async function getExecutiveSummaryAggregates() {
  return AiRepository.getExecutiveSummaryAggregates();
}

function getCachedSummary() {
  if (summaryCache.data && summaryCache.expiresAt > Date.now()) {
    return { ...summaryCache.data, cached: true };
  }
  return null;
}

function setCachedSummary(summaryPayload) {
  summaryCache = {
    data: summaryPayload,
    expiresAt: Date.now() + SUMMARY_CACHE_TTL_MS,
  };
}

function clearAiCachesForTest() {
  memoryMonthlyUsage.clear();
  insightsCacheByDays.clear();
  summaryCache = { data: null, expiresAt: 0 };
}

function invalidateAiCaches() {
  insightsCacheByDays.clear();
  summaryCache = { data: null, expiresAt: 0 };
}

function extractPlateHint(message) {
  const match = String(message || '').match(
    /\b([A-Za-z]{2})[\s-]?(\d{1,2})[\s-]?([A-Za-z]{1,3})[\s-]?(\d{1,4})\b/
  );
  if (!match) return null;
  const res = normalisePlate(match[0]);
  return res.valid ? res.plate : null;
}

async function getVehicleRiskProfile(vehicleId) {
  const data = await AiRepository.getVehicleRiskSourceData(vehicleId);
  if (!data) {
    throw AppError.notFound('Vehicle not found.', 'NOT_FOUND');
  }
  return computeVehicleRiskScore(data.vehicle, data.violations, data.challans);
}

async function buildChatContext({ userRole = 'officer', message = '' } = {}) {
  const queriedPlate = extractPlateHint(message);

  let fines = [];
  if (db.getDbStatus()) {
    try {
      fines = await FinesService.listFines();
    } catch {
      fines = getCachedFinesList();
    }
  } else {
    fines = getCachedFinesList();
  }

  const base = {
    userRole,
    queriedPlate,
    fines: fines.map((f) => ({
      violation_type: f.violation_type,
      amount: Number(f.amount),
      is_active: Boolean(f.is_active),
    })),
    kpis: {
      totalVehicles: 0,
      totalViolations: 0,
      todayViolations: 0,
      paidChallans: 0,
      unpaidChallans: 0,
      revenueCollected: 0,
      todayCollection: 0,
      pendingDues: 0,
    },
    unpaidChallans: [],
    recentViolations: [],
    topViolations: [],
    repeatedVehicles: [],
    unpaidZones: [],
    matchedVehicle: null,
    anomalies: { flags: [] },
  };

  if (!db.getDbStatus()) {
    return base;
  }

  try {
    const [snapshot, anomalyResult] = await Promise.all([
      AiRepository.getChatContextSnapshot({ plateHint: queriedPlate }),
      getAnomalyInsights({ days: 30 }).catch(() => ({ flags: [] })),
    ]);

    let matchedVehicleSummary = null;
    if (snapshot.matchedVehicle) {
      const { vehicle, violations, challans } = snapshot.matchedVehicle;
      const risk = computeVehicleRiskScore(vehicle, violations, challans);
      matchedVehicleSummary = {
        vehicle,
        totalViolations: violations.length,
        unpaidChallans: challans.filter((c) => c.status === 'unpaid'),
        risk,
      };
    }

    return {
      ...base,
      kpis: snapshot.kpis || base.kpis,
      unpaidChallans: snapshot.unpaidChallans || [],
      recentViolations: snapshot.recentViolations || [],
      topViolations: snapshot.topViolations || [],
      repeatedVehicles: snapshot.repeatedVehicles || [],
      unpaidZones: userRole === 'admin' ? snapshot.unpaidZones || [] : [],
      matchedVehicle: matchedVehicleSummary,
      anomalies: { flags: (anomalyResult?.flags || []).slice(0, 5) },
    };
  } catch (err) {
    logger.warn('Failed to build full AI chat DB context; using fallback', { code: err.code });
    return base;
  }
}

module.exports = {
  detectImageMimeFromMagicBytes,
  stripExifAndNormalize,
  checkAndIncrementMonthlyUsage,
  logAiEvent,
  computeMetricsFromRows,
  getAiMetrics,
  getAnomalyInsights,
  getExecutiveSummaryAggregates,
  getCachedSummary,
  setCachedSummary,
  clearAiCachesForTest,
  invalidateAiCaches,
  extractPlateHint,
  getVehicleRiskProfile,
  buildChatContext,
};
