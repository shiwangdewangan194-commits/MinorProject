const express = require('express');
const bcrypt = require('bcryptjs');
const { body } = require('express-validator');
const db = require('../config/db');
const { ensureCsrfToken, verifyCsrf } = require('../middleware/csrf');
const { loginLimiter } = require('../middleware/rateLimit');
const { requireLogin } = require('../middleware/auth');
const { requireDb } = require('../middleware/dbCheck');
const { handleValidationErrors, rejectUnknownFields } = require('../middleware/validate');
const OfficerService = require('../services/officerService');
const logger = require('../utils/logger');

const router = express.Router();

/**
 * GET /api/auth/me
 * Returns current authenticated user and session CSRF token.
 * Safe method, always initializes CSRF token.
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
 * Validates role tab, checks credentials, regenerates session ID.
 */
router.post(
  '/login',
  loginLimiter,
  verifyCsrf,
  rejectUnknownFields(['username', 'password', 'role']),
  [
    body('username').trim().notEmpty().withMessage('Username is required').isLength({ max: 50 }).withMessage('Username too long'),
    body('password').notEmpty().withMessage('Password is required').isLength({ max: 100 }).withMessage('Password too long'),
    body('role').isIn(['admin', 'officer']).withMessage('Role must be either admin or officer'),
  ],
  handleValidationErrors,
  async (req, res, next) => {
    const { username, password, role } = req.body;

    // Check DB status
    let dbUp = db.getDbStatus();
    if (!dbUp) {
      dbUp = await db.checkDbConnection();
    }

    if (!dbUp) {
      // Degraded Demo Mode: allow verified demo users so the user can test the full UI without crashing
      const lowerUser = username.trim().toLowerCase();
      let demoUser = null;
      if (lowerUser === 'admin' && password === 'admin123' && role === 'admin') {
        demoUser = {
          id: 1,
          username: 'admin',
          name: 'Chief Controller Sharma',
          role: 'admin',
          badge_no: 'ADM-001',
          zone: 'Headquarters',
        };
      } else if (
        (lowerUser === 'officer_rajesh' || lowerUser === 'officer_priya' || lowerUser === 'officer_amit') &&
        password === 'officer123' &&
        role === 'officer'
      ) {
        demoUser = {
          id: lowerUser === 'officer_rajesh' ? 2 : lowerUser === 'officer_priya' ? 3 : 4,
          username: lowerUser,
          name: lowerUser === 'officer_rajesh' ? 'Rajesh Kumar' : lowerUser === 'officer_priya' ? 'Priya Singh' : 'Amit Verma',
          role: 'officer',
          badge_no: lowerUser === 'officer_rajesh' ? 'OFF-101' : lowerUser === 'officer_priya' ? 'OFF-102' : 'OFF-103',
          zone: lowerUser === 'officer_rajesh' ? 'North Zone' : lowerUser === 'officer_priya' ? 'South Zone' : 'Central Zone',
        };
      }

      if (demoUser) {
        const existingCsrfToken = req.session.csrfToken;
        req.session.regenerate((err) => {
          if (err) return next(err);
          req.session.user = demoUser;
          req.session.csrfToken = existingCsrfToken;
          const csrfToken = ensureCsrfToken(req);
          logger.info(`Degraded Mode Demo Login: ${demoUser.username} (${demoUser.role})`, { requestId: req.id });
          return res.json({
            user: req.session.user,
            csrfToken,
            degradedMode: true,
          });
        });
        return;
      }

      return res.status(503).json({
        error: 'DB_UNAVAILABLE',
        message: 'Database is not connected. Use demo credentials (admin / admin123) or configure server/.env and run npm run migrate.',
      });
    }

    try {
      const [rows] = await db.pool.query(
        'SELECT id, username, password_hash, name, role, badge_no, zone FROM admins WHERE username = ?',
        [username.trim().toLowerCase()]
      );

      if (rows.length === 0) {
        logger.warn(`Failed login attempt for nonexistent user: ${username}`, { requestId: req.id });
        return res.status(401).json({
          error: 'INVALID_CREDENTIALS',
          message: 'Invalid username or password',
        });
      }

      const user = rows[0];
      const match = await bcrypt.compare(password, user.password_hash);
      if (!match) {
        logger.warn(`Failed login attempt (wrong password) for user: ${username}`, { requestId: req.id });
        return res.status(401).json({
          error: 'INVALID_CREDENTIALS',
          message: 'Invalid username or password',
        });
      }

      // Role check: enforce matching the selected tab
      if (user.role !== role) {
        logger.warn(`Role mismatch for user ${username}: stored=${user.role}, attempted=${role}`, { requestId: req.id });
        return res.status(403).json({
          error: 'ROLE_MISMATCH',
          message: `This account is not an ${role} account.`,
        });
      }

      // Successful authentication: regenerate session ID to prevent fixation
      const existingCsrfToken = req.session.csrfToken;
      req.session.regenerate((err) => {
        if (err) {
          return next(err);
        }

        req.session.user = {
          id: user.id,
          username: user.username,
          name: user.name,
          role: user.role,
          badge_no: user.badge_no,
          zone: user.zone,
        };

        // Maintain or re-issue CSRF token on new session
        req.session.csrfToken = existingCsrfToken;
        const csrfToken = ensureCsrfToken(req);

        logger.info(`Successful login: ${user.username} (${user.role})`, { requestId: req.id });

        return res.json({
          user: req.session.user,
          csrfToken,
        });
      });
    } catch (err) {
      next(err);
    }
  }
);

/**
 * POST /api/auth/change-password
 * Rate limited, requires current password, min 8 chars for new password
 */
router.post(
  '/change-password',
  requireDb,
  requireLogin,
  loginLimiter,
  verifyCsrf,
  rejectUnknownFields(['currentPassword', 'newPassword']),
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters long'),
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const result = await OfficerService.changePassword(
        {
          userId: req.session.user.id,
          currentPassword: req.body.currentPassword,
          newPassword: req.body.newPassword,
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
    res.clearCookie('connect.sid');
    logger.info(`User logged out: ${username}`, { requestId: req.id });
    return res.json({ success: true, message: 'Logged out successfully' });
  });
});

module.exports = router;
