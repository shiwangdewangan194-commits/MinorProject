const bcrypt = require('bcryptjs');
const db = require('../config/db');
const env = require('../config/env');
const OfficerRepository = require('../repositories/officerRepo');
const AppError = require('../utils/appError');
const logger = require('../utils/logger');

// Precomputed valid bcrypt hash at configured minimum cost for constant-time unknown-user checks
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('__tms_constant_time_dummy_secret__', 12);

const DEGRADED_DEMO_ACCOUNTS = {
  admin: {
    password: () => 'admin123',
    user: {
      id: 1,
      username: 'admin',
      name: 'Chief Controller Sharma',
      role: 'admin',
      badge_no: 'ADM-001',
      zone: 'Headquarters',
    },
  },
  officer_rajesh: {
    password: () => 'officer123',
    user: {
      id: 2,
      username: 'officer_rajesh',
      name: 'Rajesh Kumar',
      role: 'officer',
      badge_no: 'OFF-101',
      zone: 'North Zone',
    },
  },
  officer_priya: {
    password: () => 'officer123',
    user: {
      id: 3,
      username: 'officer_priya',
      name: 'Priya Singh',
      role: 'officer',
      badge_no: 'OFF-102',
      zone: 'South Zone',
    },
  },
  officer_amit: {
    password: () => 'officer123',
    user: {
      id: 4,
      username: 'officer_amit',
      name: 'Amit Verma',
      role: 'officer',
      badge_no: 'OFF-103',
      zone: 'Central Zone',
    },
  },
  officer_neha: {
    password: () => 'officer123',
    user: {
      id: 5,
      username: 'officer_neha',
      name: 'Neha Gupta',
      role: 'officer',
      badge_no: 'OFF-104',
      zone: 'East Zone',
    },
  },
  officer_vikram: {
    password: () => 'officer123',
    user: {
      id: 6,
      username: 'officer_vikram',
      name: 'Vikram Deshmukh',
      role: 'officer',
      badge_no: 'OFF-105',
      zone: 'West Zone',
    },
  },
};

class AuthService {
  static resolveDegradedDemoUser({ username, password, role }) {
    if (env.isProduction) {
      return null;
    }
    const lowerUser = String(username || '')
      .trim()
      .toLowerCase();
    const candidate = DEGRADED_DEMO_ACCOUNTS[lowerUser];
    if (!candidate) {
      return null;
    }
    if (candidate.user.role === role && password === candidate.password()) {
      return { ...candidate.user };
    }
    return null;
  }

  static async authenticate({ username, password, role, requestId }) {
    const cleanUsername = String(username || '')
      .trim()
      .toLowerCase();

    let dbUp = db.getDbStatus();
    if (!dbUp) {
      dbUp = await db.checkDbConnection();
    }

    if (!dbUp) {
      const demoUser = this.resolveDegradedDemoUser({ username: cleanUsername, password, role });
      if (demoUser) {
        logger.info(`Degraded Mode Demo Login: ${demoUser.username} (${demoUser.role})`, {
          requestId,
        });
        return { user: demoUser, degradedMode: true };
      }
      throw AppError.serviceUnavailable(
        'Database is not connected. Configure server/.env and run npm run migrate.',
        'DB_UNAVAILABLE'
      );
    }

    const user = await OfficerRepository.findAuthByUsername(cleanUsername);

    if (!user) {
      // Constant-time mitigation against timing-based username enumeration
      await bcrypt.compare(password, DUMMY_PASSWORD_HASH);
      logger.warn(`Failed login attempt for nonexistent user: ${cleanUsername}`, { requestId });
      throw AppError.unauthorized('Invalid username or password', 'INVALID_CREDENTIALS');
    }

    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) {
      logger.warn(`Failed login attempt (wrong password) for user: ${cleanUsername}`, {
        requestId,
      });
      throw AppError.unauthorized('Invalid username or password', 'INVALID_CREDENTIALS');
    }

    if (user.role !== role) {
      logger.warn(
        `Role mismatch for user ${cleanUsername}: stored=${user.role}, attempted=${role}`,
        { requestId }
      );
      throw AppError.forbidden(`This account is not an ${role} account.`, 'ROLE_MISMATCH');
    }

    return {
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
        badge_no: user.badge_no,
        zone: user.zone,
      },
      degradedMode: false,
    };
  }
}

module.exports = AuthService;
module.exports.DUMMY_PASSWORD_HASH = DUMMY_PASSWORD_HASH;
