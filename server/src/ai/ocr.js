const sharp = require('sharp');
const { createWorker } = require('tesseract.js');
const { normalisePlate } = require('../utils/plate');
const logger = require('../utils/logger');

const OCR_TIMEOUT_MS = 12000;
let workerPromise = null;

async function getOcrWorker() {
  if (!workerPromise) {
    workerPromise = (async () => {
      const worker = await createWorker('eng');
      await worker.setParameters({
        tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789- ',
      });
      return worker;
    })().catch((err) => {
      workerPromise = null;
      throw err;
    });
  }
  return workerPromise;
}

async function terminateOcrWorker() {
  if (workerPromise) {
    try {
      const worker = await workerPromise;
      await worker.terminate();
    } catch {
      // Ignore cleanup errors on shutdown
    } finally {
      workerPromise = null;
    }
  }
}

/**
 * Preprocess image buffer for license plate OCR: grayscale, contrast normalization, upscale if small, sharpen.
 */
async function preprocessPlateForOcr(imageBuffer) {
  const meta = await sharp(imageBuffer).metadata();
  let pipeline = sharp(imageBuffer).grayscale().normalize().sharpen();
  if (meta.width && meta.width < 600) {
    pipeline = pipeline.resize({ width: 600, kernel: sharp.kernel.lanczos3 });
  }
  return pipeline.png().toBuffer();
}

/**
 * Extract best Indian registration plate candidate from raw OCR text.
 */
function extractPlateCandidate(rawText) {
  const cleaned = String(rawText || '')
    .toUpperCase()
    .replace(/[^A-Z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return null;

  // Try matching standard Indian plate substrings across lines/tokens
  const regex = /\b([A-Z]{2})[\s-]?(\d{1,2})[\s-]?([A-Z]{1,3})[\s-]?(\d{1,4})\b/g;
  const matches = [...cleaned.matchAll(regex)];
  for (const m of matches) {
    const candidate = `${m[1]}-${m[2].padStart(2, '0')}-${m[3]}-${m[4].padStart(4, '0')}`;
    const norm = normalisePlate(candidate);
    if (norm.valid) {
      return norm.plate;
    }
  }

  // Fallback: strip all spaces/hyphens on short OCR output
  const compact = cleaned.replace(/[\s-]+/g, '');
  const normCompact = normalisePlate(compact);
  if (normCompact.valid) {
    return normCompact.plate;
  }

  return null;
}

/**
 * Run local Tesseract.js OCR on an image buffer with timeout protection.
 */
async function recognizePlateLocal(imageBuffer) {
  const processed = await preprocessPlateForOcr(imageBuffer);
  const worker = await getOcrWorker();

  let timer;
  const timeoutPromise = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('LOCAL_OCR_TIMEOUT')), OCR_TIMEOUT_MS);
  });

  try {
    const result = await Promise.race([worker.recognize(processed), timeoutPromise]);
    const rawText = String(result?.data?.text || '').trim();
    const rawConfidence = Number(result?.data?.confidence || 0);
    const confidence = Math.max(0, Math.min(1, Number((rawConfidence / 100).toFixed(2))));
    const plate = extractPlateCandidate(rawText);

    return {
      rawText: plate || rawText,
      plate,
      confidence,
      source: 'local-ocr',
    };
  } catch (err) {
    logger.warn('Local OCR plate recognition failed', { reason: err.message });
    return {
      rawText: '',
      plate: null,
      confidence: 0,
      source: 'local-ocr',
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

module.exports = {
  getOcrWorker,
  terminateOcrWorker,
  preprocessPlateForOcr,
  extractPlateCandidate,
  recognizePlateLocal,
};
