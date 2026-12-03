const express = require('express');
const multer = require('multer');
const { body, query } = require('express-validator');
const { requireLogin, requireRole } = require('../middleware/auth');
const { requireDb } = require('../middleware/dbCheck');
const { verifyCsrf } = require('../middleware/csrf');
const { handleValidationErrors, rejectUnknownFields } = require('../middleware/validate');
const { validateIdParam } = require('../validators/params');
const {
  plateReadLimiter,
  suggestLimiter,
  summaryLimiter,
  chatLimiter,
} = require('../middleware/rateLimit');
const {
  AiError,
  getConfig,
  isAiConfigured,
  isGeminiConfigured,
  readPlateFromImage,
  suggestViolation,
  summarizeDashboard,
  chatWithAi,
} = require('../ai/provider');
const {
  detectImageMimeFromMagicBytes,
  stripExifAndNormalize,
  checkAndIncrementMonthlyUsage,
  logAiEvent,
  getAiMetrics,
  getAnomalyInsights,
  getExecutiveSummaryAggregates,
  getCachedSummary,
  setCachedSummary,
  buildChatContext,
  getVehicleRiskProfile,
} = require('../services/aiService');
const FinesService = require('../services/finesService');
const AuditService = require('../services/auditService');
const { getCachedFinesList } = require('../config/fines');
const { normalisePlate } = require('../utils/plate');
const { getDbStatus } = require('../config/db');
const logger = require('../utils/logger');

const router = express.Router();

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_BYTES,
    files: 1,
    fields: 5,
  },
});

function handleUploadSingle(req, res, next) {
  upload.single('image')(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({
        error: 'FILE_TOO_LARGE',
        message: 'Image file exceeds the 5 MB size limit.',
      });
    }
    return res.status(400).json({
      error: 'UPLOAD_ERROR',
      message: 'Invalid file upload request.',
    });
  });
}

function sendAiError(req, res, err, next) {
  if (err instanceof AiError) {
    logger.warn('AI route error', {
      errorCode: err.code,
      requestId: req.id,
      userId: req.session?.user?.id || null,
    });
    return res.status(err.status).json({
      error: err.code,
      message: err.message,
    });
  }
  return next(err);
}

/**
 * GET /api/ai/status
 * Reports whether AI assistance is configured (never exposes AI_API_KEY).
 */
router.get('/ai/status', requireLogin, (_req, res) => {
  const configured = isAiConfigured();
  const geminiEnabled = isGeminiConfigured();
  const { provider, model, monthlyLimit } = getConfig();
  return res.json({
    enabled: configured,
    provider: configured ? provider || 'gemini' : null,
    geminiEnabled,
    ocrEngine: provider === 'mock' ? 'mock' : 'tesseract.js',
    ocrEnabled: configured,
    model: geminiEnabled ? model : null,
    monthlyLimit,
    message: configured
      ? null
      : 'AI assistance is not configured. You can still enter details manually.',
  });
});

/**
 * POST /api/ai/plate-read
 * Accepts multipart image field "image", validates magic bytes, strips EXIF, and reads plate.
 */
router.post(
  '/ai/plate-read',
  requireLogin,
  verifyCsrf,
  plateReadLimiter,
  handleUploadSingle,
  async (req, res, next) => {
    const userId = req.session.user.id;
    try {
      if (!isAiConfigured()) {
        throw new AiError(
          'AI_DISABLED',
          'AI assistance is not configured. You can still enter details manually.',
          503
        );
      }

      if (!req.file || !Buffer.isBuffer(req.file.buffer)) {
        return res.status(400).json({
          error: 'VALIDATION_ERROR',
          message: 'Image file is required under field "image".',
        });
      }

      if (!ALLOWED_MIMES.has(req.file.mimetype)) {
        return res.status(400).json({
          error: 'INVALID_IMAGE',
          message: 'Only JPEG, PNG, and WebP images are supported.',
        });
      }

      const detectedMime = detectImageMimeFromMagicBytes(req.file.buffer);
      if (!detectedMime || !ALLOWED_MIMES.has(detectedMime)) {
        return res.status(400).json({
          error: 'INVALID_IMAGE',
          message: 'Uploaded file signature does not match a valid JPEG, PNG, or WebP image.',
        });
      }

      await checkAndIncrementMonthlyUsage(userId);

      // Strip EXIF (GPS, device info) and normalize orientation in memory
      const cleanBuffer = await stripExifAndNormalize(req.file.buffer, detectedMime);

      const aiResult = await readPlateFromImage(cleanBuffer, detectedMime);
      const confidence = Number(aiResult?.confidence || 0);
      const rawText = aiResult?.rawText ? String(aiResult.rawText).trim() : '';
      const source = aiResult?.source || (getConfig().provider === 'mock' ? 'mock' : 'local-ocr');

      let normalisedPlate = null;
      let isValidFormat = false;
      if (rawText) {
        try {
          const plateRes = normalisePlate(rawText);
          if (plateRes?.valid && plateRes.plate) {
            normalisedPlate = plateRes.plate;
            isValidFormat = true;
          }
        } catch {
          normalisedPlate = null;
          isValidFormat = false;
        }
      }

      if (!isValidFormat || !normalisedPlate) {
        await logAiEvent({ type: 'plate_read', userId, outcome: 'rejected', confidence });
        return res.json({
          plate: null,
          confidence,
          rawText,
          normalised: false,
          lowConfidence: confidence < 0.7,
          source,
          reason:
            'Could not detect a valid Indian license plate format. Please enter the plate manually.',
        });
      }

      if (confidence < 0.7) {
        await logAiEvent({ type: 'plate_read', userId, outcome: 'rejected', confidence });
        return res.json({
          plate: null,
          confidence,
          rawText,
          normalised: false,
          lowConfidence: true,
          source,
          reason:
            'Confidence is below 70%. Please type the plate number manually to avoid mistakes.',
        });
      }

      await logAiEvent({ type: 'plate_read', userId, outcome: 'accepted', confidence });
      return res.json({
        plate: normalisedPlate,
        confidence,
        rawText,
        normalised: true,
        lowConfidence: false,
        source,
        reason: null,
      });
    } catch (err) {
      await logAiEvent({ type: 'plate_read', userId, outcome: 'error' });
      return sendAiError(req, res, err, next);
    }
  }
);

/**
 * POST /api/ai/suggest-violation
 * Suggests an active violation type from an officer's field description; fine is always server-owned.
 */
router.post(
  '/ai/suggest-violation',
  requireLogin,
  verifyCsrf,
  suggestLimiter,
  rejectUnknownFields(['description']),
  [
    body('description')
      .isString()
      .withMessage('Description must be text')
      .trim()
      .isLength({ min: 3, max: 300 })
      .withMessage('Description must be between 3 and 300 characters'),
  ],
  handleValidationErrors,
  async (req, res, next) => {
    const userId = req.session.user.id;
    try {
      if (!isAiConfigured()) {
        throw new AiError(
          'AI_DISABLED',
          'AI assistance is not configured. You can still enter details manually.',
          503
        );
      }

      await checkAndIncrementMonthlyUsage(userId);

      // Load active violation types and fines from server source of truth
      let activeFinesList = [];
      if (getDbStatus()) {
        try {
          const allFines = await FinesService.listFines();
          activeFinesList = allFines.filter((f) => f.is_active !== 0 && f.is_active !== false);
        } catch {
          activeFinesList = [];
        }
      }
      if (activeFinesList.length === 0) {
        activeFinesList = getCachedFinesList().filter(
          (f) => f.is_active !== 0 && f.is_active !== false
        );
      }

      const fineMap = {};
      for (const item of activeFinesList) {
        fineMap[item.violation_type] = Number(item.amount);
      }
      const allowedTypes = Object.keys(fineMap);

      const aiResult = await suggestViolation(req.body.description, allowedTypes);
      const suggested = aiResult?.violationType;

      if (!suggested || !Object.prototype.hasOwnProperty.call(fineMap, suggested)) {
        await logAiEvent({
          type: 'suggest',
          userId,
          outcome: 'rejected',
          confidence: Number(aiResult?.confidence || 0),
        });
        return res.json({
          violationType: null,
          fineAmount: null,
          confidence: Number(aiResult?.confidence || 0),
          reason: 'No matching violation type',
        });
      }

      const reason =
        typeof aiResult.reason === 'string'
          ? aiResult.reason.trim().slice(0, 120)
          : 'Matched from field description';

      return res.json({
        violationType: suggested,
        fineAmount: fineMap[suggested],
        confidence: Number(aiResult.confidence || 0),
        reason,
        source: getConfig().provider === 'mock' ? 'mock' : 'gemini',
      });
    } catch (err) {
      await logAiEvent({ type: 'suggest', userId, outcome: 'error' });
      return sendAiError(req, res, err, next);
    }
  }
);

/**
 * POST /api/ai/events
 * Records officer decision (accepted / rejected / edited) for an AI suggestion without storing descriptions.
 */
router.post(
  '/ai/events',
  requireLogin,
  verifyCsrf,
  rejectUnknownFields(['type', 'outcome', 'confidence', 'suggestedType']),
  [
    body('type')
      .isIn(['plate_read', 'suggest', 'summary', 'chat', 'risk_scan'])
      .withMessage('Invalid AI event type'),
    body('outcome')
      .isIn(['accepted', 'rejected', 'edited', 'ignored', 'error'])
      .withMessage('Invalid AI event outcome'),
    body('confidence')
      .optional({ nullable: true })
      .isFloat({ min: 0, max: 1 })
      .withMessage('Confidence must be between 0 and 1'),
    body('suggestedType').optional({ nullable: true }).isString().trim().isLength({ max: 80 }),
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      await logAiEvent({
        type: req.body.type,
        userId: req.session.user.id,
        outcome: req.body.outcome,
        confidence:
          req.body.confidence !== undefined && req.body.confidence !== null
            ? Number(req.body.confidence)
            : null,
        suggestedType: req.body.suggestedType || null,
      });
      return res.json({ ok: true });
    } catch (err) {
      return next(err);
    }
  }
);

/**
 * GET /api/ai/metrics
 * Admin-only per-feature accuracy and feedback metrics.
 */
router.get('/ai/metrics', requireDb, requireLogin, requireRole('admin'), async (req, res, next) => {
  try {
    const metrics = await getAiMetrics();
    return res.json(metrics);
  } catch (err) {
    logger.warn('Failed to fetch AI metrics', {
      errorCode: err.code || 'METRICS_ERR',
      requestId: req.id,
    });
    return next(err);
  }
});

/**
 * GET /api/ai/insights
 * Admin-only statistical anomaly detection (no external AI call; cached 5 minutes per period).
 */
router.get(
  '/ai/insights',
  requireDb,
  requireLogin,
  requireRole('admin'),
  [query('days').optional().isIn(['7', '30', '90']).withMessage('days must be 7, 30, or 90')],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const forceRefresh = req.query.refresh === 'true';
      const days = req.query.days ? Number(req.query.days) : 30;
      const insights = await getAnomalyInsights({ forceRefresh, days });

      await AuditService.logAction({
        actor_id: req.session.user.id,
        actor_name: req.session.user.name || req.session.user.username,
        action: 'VIEW_AI_INSIGHTS',
        entity: 'ai_insights',
        entity_id: null,
        details: { flagCount: insights.flags.length, days: insights.days, cached: insights.cached },
        ip: req.ip,
      });

      return res.json(insights);
    } catch (err) {
      logger.warn('Failed to generate AI insights', {
        errorCode: err.code || 'INSIGHTS_ERR',
        requestId: req.id,
      });
      return next(err);
    }
  }
);

/**
 * GET /api/ai/summary
 * Admin-only 3-sentence dashboard summary from aggregated metrics (cached 1 hour).
 */
router.get(
  '/ai/summary',
  requireDb,
  requireLogin,
  requireRole('admin'),
  summaryLimiter,
  async (req, res, next) => {
    const userId = req.session.user.id;
    try {
      if (!isAiConfigured()) {
        throw new AiError('AI_DISABLED', 'AI assistance is not configured.', 503);
      }

      const cached = getCachedSummary();
      if (cached) {
        return res.json(cached);
      }

      await checkAndIncrementMonthlyUsage(userId);

      const aggregates = await getExecutiveSummaryAggregates();

      const result = await summarizeDashboard(aggregates);
      const payload = {
        summary: result.summary,
        generatedAt: new Date().toISOString(),
        source: getConfig().provider === 'mock' ? 'mock' : 'gemini',
      };
      setCachedSummary(payload);
      await logAiEvent({ type: 'summary', userId, outcome: 'accepted' });

      return res.json({ ...payload, cached: false });
    } catch (err) {
      await logAiEvent({ type: 'summary', userId, outcome: 'error' });
      return sendAiError(req, res, err, next);
    }
  }
);

/**
 * POST /api/ai/chat
 * Context-aware TMS AI Copilot Chatbot endpoint.
 */
router.post(
  '/ai/chat',
  requireLogin,
  verifyCsrf,
  chatLimiter,
  rejectUnknownFields(['message', 'history', 'context']),
  [
    body('message')
      .isString()
      .withMessage('Message must be text')
      .trim()
      .isLength({ min: 1, max: 500 })
      .withMessage('Message must be between 1 and 500 characters'),
    body('history')
      .optional()
      .isArray({ max: 10 })
      .withMessage('History must be an array of at most 10 turns'),
    body('context').optional().isObject().withMessage('Context must be an object'),
  ],
  handleValidationErrors,
  async (req, res, next) => {
    const userId = req.session.user.id;
    const userRole = req.session.user.role || 'officer';
    try {
      if (!isAiConfigured()) {
        throw new AiError(
          'AI_DISABLED',
          'AI assistance is not configured. You can still use manual navigation.',
          503
        );
      }

      await checkAndIncrementMonthlyUsage(userId);

      const safeHistory = Array.isArray(req.body.history)
        ? req.body.history
            .filter(
              (m) =>
                m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string'
            )
            .slice(-6)
            .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 500) }))
        : [];

      const liveContext = await buildChatContext({
        userRole,
        message: req.body.message,
      });
      if (req.body.context?.page) {
        liveContext.currentPage = String(req.body.context.page).slice(0, 60);
      }

      const result = await chatWithAi(req.body.message, safeHistory, liveContext);
      await logAiEvent({ type: 'chat', userId, outcome: 'accepted', confidence: 0.95 });

      return res.json({
        reply: result.reply,
        suggestedActions: result.suggestedActions || [],
        quickFollowUps: result.quickFollowUps || [],
        provider: getConfig().provider || 'gemini',
        source: getConfig().provider === 'mock' ? 'mock' : 'gemini',
      });
    } catch (err) {
      await logAiEvent({ type: 'chat', userId, outcome: 'error' });
      return sendAiError(req, res, err, next);
    }
  }
);

/**
 * GET /api/ai/vehicle-risk/:id
 * Computes real-time AI Risk Score (0-100) and enforcement recommendation for a vehicle.
 */
router.get(
  '/ai/vehicle-risk/:id',
  requireDb,
  requireLogin,
  validateIdParam('id', 'vehicle ID'),
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const profile = await getVehicleRiskProfile(Number(req.params.id));
      return res.json(profile);
    } catch (err) {
      return next(err);
    }
  }
);

module.exports = router;
