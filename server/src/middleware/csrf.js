const crypto = require('crypto');

function safeCompareStrings(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') {
    return false;
  }
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

function ensureCsrfToken(req) {
  if (!req.session) {
    return null;
  }
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  }
  return req.session.csrfToken;
}

function verifyCsrf(req, res, next) {
  // Safe HTTP methods do not mutate state
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    return next();
  }

  if (!req.session) {
    return res.status(403).json({
      error: 'CSRF_INVALID',
      message: 'Session unavailable for CSRF validation',
    });
  }

  const rawHeader = req.headers['x-csrf-token'];
  const tokenHeader = Array.isArray(rawHeader) ? rawHeader[0] : rawHeader;
  const sessionToken = req.session.csrfToken;

  if (!tokenHeader || !sessionToken || !safeCompareStrings(tokenHeader, sessionToken)) {
    return res.status(403).json({
      error: 'CSRF_INVALID',
      message: 'Invalid or missing CSRF token. Please refresh the page and try again.',
    });
  }

  return next();
}

module.exports = {
  ensureCsrfToken,
  verifyCsrf,
  safeCompareStrings,
};
