const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const env = require('../config/env');
const logger = require('../utils/logger');
const { seedData } = require('./seed');

async function migrate() {
  logger.info(`Starting database migration on ${env.DB_HOST}:${env.DB_PORT}...`);

  let connection;
  try {
    connection = await mysql.createConnection({
      host: env.DB_HOST,
      port: env.DB_PORT,
      user: env.DB_USER,
      password: env.DB_PASSWORD,
      multipleStatements: true,
    });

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
      const [adminTableCheck] = await connection.query(
        "SHOW TABLES LIKE 'admins'"
      );
      if (adminTableCheck.length > 0) {
        // admins table already exists from initial schema.sql
        logger.info('Legacy schema detected. Marking 001_initial.sql as applied.');
        await connection.query(
          'INSERT INTO `schema_migrations` (`version`) VALUES (?)',
          ['001_initial.sql']
        );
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

      // Execute migration within transaction
      await connection.beginTransaction();
      try {
        await connection.query(sql);
        await connection.query(
          'INSERT INTO `schema_migrations` (`version`) VALUES (?)',
          [file]
        );
        await connection.commit();
        logger.info(`Applied migration: ${file} successfully.`);
        newMigrationsCount++;
      } catch (migrationErr) {
        await connection.rollback();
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

module.exports = { migrate };
