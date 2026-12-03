const mysql = require('mysql2/promise');
const session = require('express-session');
const env = require('./env');
const logger = require('../utils/logger');

const HEALTH_TIMEOUT_MS = 2000;

const poolConfig = {
  host: env.DB_HOST,
  port: env.DB_PORT,
  user: env.DB_USER,
  password: env.DB_PASSWORD,
  database: env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: HEALTH_TIMEOUT_MS,
  timezone: '+00:00', // store UTC
  dateStrings: true,
  ...(env.DB_SSL
    ? {
        ssl: {
          rejectUnauthorized: env.DB_SSL_REJECT_UNAUTHORIZED,
        },
      }
    : {}),
};

const pool = mysql.createPool(poolConfig);

// Keep the MySQL session clock in UTC so NOW()/CURRENT_TIMESTAMP values match the
// "store UTC" contract (the client converts them to Asia/Kolkata for display).
if (typeof pool.on === 'function') {
  pool.on('connection', (connection) => {
    connection.query("SET time_zone = '+00:00'", (err) => {
      if (err) {
        logger.warn(`Could not set session time_zone to UTC: ${err.message}`);
      }
    });
  });
}

let isDbHealthy = false;

async function checkDbConnection() {
  let timer;
  try {
    const timeoutPromise = new Promise((_, reject) => {
      timer = setTimeout(() => {
        reject(new Error(`Database health check timed out after ${HEALTH_TIMEOUT_MS}ms`));
      }, HEALTH_TIMEOUT_MS);
    });

    const queryPromise = (async () => {
      const connection = await pool.getConnection();
      try {
        await connection.query('SELECT 1');
      } finally {
        connection.release();
      }
      return true;
    })();

    await Promise.race([queryPromise, timeoutPromise]);
    isDbHealthy = true;
    return true;
  } catch (err) {
    isDbHealthy = false;
    logger.warn(`Database connection check failed: ${err.message}`);
    return false;
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}

function getDbStatus() {
  return isDbHealthy;
}

function setDbStatus(status) {
  isDbHealthy = status;
}

/**
 * Executes a callback within a managed database transaction.
 */
async function withTransaction(callback) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await callback(connection);
    await connection.commit();
    return result;
  } catch (err) {
    try {
      await connection.rollback();
    } catch (rollbackErr) {
      // Never mask the original failure with a rollback failure
      logger.warn(`Transaction rollback failed: ${rollbackErr.message}`);
    }
    throw err;
  } finally {
    connection.release();
  }
}

class ResilientSessionStore extends session.Store {
  constructor(mysqlStore, memoryStore) {
    super();
    this.mysqlStore = mysqlStore;
    this.memoryStore = memoryStore;
  }

  get(sid, fn) {
    if (!isDbHealthy || !this.mysqlStore) {
      return this.memoryStore.get(sid, fn);
    }
    this.mysqlStore.get(sid, (err, sess) => {
      if (err) {
        logger.warn(`Session store get fallback: ${err.message}`);
        return this.memoryStore.get(sid, fn);
      }
      return fn(null, sess);
    });
  }

  set(sid, sess, fn) {
    this.memoryStore.set(sid, sess, () => {});

    if (!isDbHealthy || !this.mysqlStore) {
      return fn ? fn(null) : undefined;
    }
    this.mysqlStore.set(sid, sess, (err) => {
      if (err) {
        logger.warn(`Session store set fallback: ${err.message}`);
        return fn ? fn(null) : undefined;
      }
      return fn ? fn(null) : undefined;
    });
  }

  destroy(sid, fn) {
    this.memoryStore.destroy(sid, () => {});
    if (!isDbHealthy || !this.mysqlStore) {
      return fn ? fn(null) : undefined;
    }
    this.mysqlStore.destroy(sid, () => {
      return fn ? fn(null) : undefined;
    });
  }

  touch(sid, sess, fn) {
    if (this.memoryStore.touch) {
      this.memoryStore.touch(sid, sess, () => {});
    }
    if (!isDbHealthy || !this.mysqlStore) {
      return fn ? fn(null) : undefined;
    }
    if (this.mysqlStore.touch) {
      this.mysqlStore.touch(sid, sess, () => {
        return fn ? fn(null) : undefined;
      });
    } else if (fn) {
      fn(null);
    }
  }

  async close() {
    if (this.mysqlStore && typeof this.mysqlStore.close === 'function') {
      await this.mysqlStore.close();
    }
  }
}

/**
 * Creates appropriate session store.
 * Uses ResilientSessionStore that falls back to MemoryStore when DB is unavailable.
 */
function createSessionStore() {
  const memoryStore = new session.MemoryStore();
  if (env.isTest) {
    return memoryStore;
  }

  try {
    const MySQLStore = require('express-mysql-session')(session);
    const sessionStoreOptions = {
      clearExpired: true,
      checkExpirationInterval: 900000, // 15 mins
      expiration: 8 * 60 * 60 * 1000, // 8 hours
      createDatabaseTable: true,
      schema: {
        tableName: 'sessions',
        columnNames: {
          session_id: 'session_id',
          expires: 'expires',
          data: 'data',
        },
      },
    };

    const mysqlStore = new MySQLStore(sessionStoreOptions, pool);
    mysqlStore.on('error', (err) => {
      logger.warn(`MySQL session store warning: ${err.message}. Degraded session handling.`);
    });
    return new ResilientSessionStore(mysqlStore, memoryStore);
  } catch (err) {
    logger.warn(`Falling back to memory session store: ${err.message}`);
    return memoryStore;
  }
}

async function closeDbConnections(sessionStore = null) {
  if (sessionStore && typeof sessionStore.close === 'function') {
    try {
      await sessionStore.close();
    } catch (err) {
      logger.warn(`Session store close warning: ${err.message}`);
    }
  }
  await pool.end();
}

module.exports = {
  pool,
  withTransaction,
  checkDbConnection,
  getDbStatus,
  setDbStatus,
  createSessionStore,
  closeDbConnections,
};
