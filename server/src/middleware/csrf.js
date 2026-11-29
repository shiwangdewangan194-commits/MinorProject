const crypto = require('crypto');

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

  const tokenHeader = req.headers['x-csrf-token'];
  const sessionToken = req.session.csrfToken;

  if (!tokenHeader || !sessionToken || tokenHeader !== sessionToken) {
    return res.status(403).json({
      error: 'CSRF_INVALID',
      message: 'Invalid or missing CSRF token. Please refresh the page and try again.',
    });
  }

  next();
}

module.exports = {
  ensureCsrfToken,
  verifyCsrf,
};
