const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const env = require('../config/env');
const logger = require('../utils/logger');
const { seedData } = require('./seed');

// MySQL error codes that mean "this schema change is already in place".
// A database created from schema.sql already contains the later columns/indexes,
// so re-running ALTER/CREATE INDEX migrations must not abort the whole migration.
const ALREADY_APPLIED_ERRNOS = new Set([
  1060, // ER_DUP_FIELDNAME  - column already exists
  1061, // ER_DUP_KEYNAME    - index already exists
]);

/**
 * Splits a migration file into individual statements (comments removed).
 * Migration files only contain plain DDL/DML, so splitting on a trailing ';' is safe.
 */
function splitSqlStatements(sql) {
  const withoutComments = sql
    .split(/\r?\n/)
    .filter((line) => !/^\s*--/.test(line))
    .join('\n');
  return withoutComments
    .split(/;\s*(?:\r?\n|$)/)
    .map((stmt) => stmt.trim())
    .filter(Boolean);
}

async function runMigrationFile(connection, sql, file) {
  for (const statement of splitSqlStatements(sql)) {
    try {
      await connection.query(statement);
    } catch (err) {
      if (ALREADY_APPLIED_ERRNOS.has(err.errno)) {
        logger.info(`Migration ${file}: skipping already-applied change (${err.message})`);
        continue;
      }
      throw err;
    }
  }
}

async function migrate() {
  logger.info(`Starting database migration on ${env.DB_HOST}:${env.DB_PORT}...`);

  let connection;
  try {
    connection = await mysql.createConnection({
      host: env.DB_HOST,
      port: env.DB_PORT,
      user: env.DB_USER,
      password: env.DB_PASSWORD,
      ssl: env.DB_SSL ? {
        rejectUnauthorized: env.DB_SSL_REJECT_UNAUTHORIZED,
      } : undefined,
      multipleStatements: true,
      // Match the application pool (config/db.js): timestamps are written/read as UTC.
      timezone: '+00:00',
    });
    await connection.query("SET time_zone = '+00:00'");

    // 1. Ensure target database exists
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${env.DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await connection.query(`USE \`${env.DB_NAME}\``);

    // 2. Ensure schema_migrations table exists
    await connection.query(`
      CREATE TABLE IF NOT EXISTS \`schema_migrations\` (
        \`version\` VARCHAR(50) PRIMARY KEY,
        \`applied_at\` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `);

    // Get list of already applied migrations
    const [appliedRows] = await connection.query('SELECT `version` FROM `schema_migrations`');
    const appliedSet = new Set(appliedRows.map((r) => r.version));

    // Handle legacy database that already had tables before migrations tracking
    if (appliedSet.size === 0) {
      const [adminTableCheck] = await connection.query("SHOW TABLES LIKE 'admins'");
      if (adminTableCheck.length > 0) {
        // admins table already exists from initial schema.sql
        logger.info('Legacy schema detected. Marking 001_initial.sql as applied.');
        await connection.query('INSERT INTO `schema_migrations` (`version`) VALUES (?)', [
          '001_initial.sql',
        ]);
        appliedSet.add('001_initial.sql');
      }
    }

    // 3. Read migration files in order
    const migrationsDir = path.join(__dirname, 'migrations');
    const files = fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    let newMigrationsCount = 0;

    for (const file of files) {
      if (appliedSet.has(file)) {
        continue;
      }

      logger.info(`Applying migration: ${file}...`);
      const filePath = path.join(migrationsDir, file);
      const sql = fs.readFileSync(filePath, 'utf8');

      // MySQL DDL auto-commits, so a wrapping transaction cannot roll a migration back.
      // Statements are run one by one and the version is recorded only after all succeed.
      try {
        await runMigrationFile(connection, sql, file);
        await connection.query('INSERT INTO `schema_migrations` (`version`) VALUES (?)', [file]);
        logger.info(`Applied migration: ${file} successfully.`);
        newMigrationsCount++;
      } catch (migrationErr) {
        throw new Error(`Failed to apply migration ${file}: ${migrationErr.message}`);
      }
    }

    if (newMigrationsCount === 0) {
      logger.info('No new migrations to apply. Database schema is up to date.');
    } else {
      logger.info(`Applied ${newMigrationsCount} new migration(s).`);
    }

    // 4. Seed demo data (only seeds if admins table is empty)
    await seedData(connection);

    logger.info('Migration process finished successfully.');
    return { applied: newMigrationsCount, success: true };
  } catch (err) {
    logger.error('Migration failed: ' + err.message);
    if (err.code === 'ECONNREFUSED') {
      console.error(
        `\n[ERROR] Could not connect to MySQL at ${env.DB_HOST}:${env.DB_PORT}. Is MySQL running?\nPlease check your credentials in server/.env and start MySQL service.\n`
      );
    }
    throw err;
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

if (require.main === module) {
  migrate()
    .then(() => {
      process.exit(0);
    })
    .catch(() => {
      process.exit(1);
    });
}

module.exports = { migrate, splitSqlStatements };
