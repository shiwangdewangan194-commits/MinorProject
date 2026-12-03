const express = require('express');
const env = require('../config/env');
const { ensureCsrfToken, verifyCsrf } = require('../middleware/csrf');
const { loginLimiter, changePasswordLimiter } = require('../middleware/rateLimit');
const { requireLogin } = require('../middleware/auth');
const { requireDb } = require('../middleware/dbCheck');
const { handleValidationErrors, rejectUnknownFields } = require('../middleware/validate');
const { loginValidationRules, changePasswordValidationRules } = require('../validators');
const AuthService = require('../services/authService');
const OfficerService = require('../services/officerService');
const logger = require('../utils/logger');

const router = express.Router();

/**
 * GET /api/auth/me
 * Returns current authenticated user and session CSRF token.
 */
router.get('/me', (req, res) => {
  const csrfToken = ensureCsrfToken(req);
  return res.json({
    user: req.session?.user || null,
    csrfToken,
  });
});

/**
 * POST /api/auth/login
 * Validates role tab, delegates credential check to AuthService, regenerates session ID.
 */
router.post(
  '/login',
  loginLimiter,
  verifyCsrf,
  rejectUnknownFields(['username', 'password', 'role']),
  loginValidationRules,
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const { user, degradedMode } = await AuthService.authenticate({
        username: req.body.username,
        password: req.body.password,
        role: req.body.role,
        requestId: req.id,
      });

      const existingCsrfToken = req.session.csrfToken;
      req.session.regenerate((err) => {
        if (err) {
          return next(err);
        }

        req.session.user = user;
        req.session.csrfToken = existingCsrfToken;
        const csrfToken = ensureCsrfToken(req);

        logger.info(`Successful login: ${user.username} (${user.role})`, { requestId: req.id });

        return res.json({
          user: req.session.user,
          csrfToken,
          ...(degradedMode ? { degradedMode: true } : {}),
        });
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/auth/change-password
 */
router.post(
  '/change-password',
  requireDb,
  requireLogin,
  changePasswordLimiter,
  verifyCsrf,
  rejectUnknownFields(['currentPassword', 'newPassword']),
  changePasswordValidationRules,
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const result = await OfficerService.changePassword(
        {
          userId: req.session.user.id,
          currentPassword: req.body.currentPassword,
          newPassword: req.body.newPassword,
          currentSessionId: req.sessionID,
        },
        req.session.user
      );
      return res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/auth/logout
 */
router.post('/logout', verifyCsrf, (req, res, next) => {
  const username = req.session?.user?.username || 'unknown';
  req.session.destroy((err) => {
    if (err) {
      return next(err);
    }
    res.clearCookie(env.SESSION_COOKIE_NAME, env.getSessionCookieClearOptions());
    logger.info(`User logged out: ${username}`, { requestId: req.id });
    return res.json({ success: true, message: 'Logged out successfully' });
  });
});

module.exports = router;
