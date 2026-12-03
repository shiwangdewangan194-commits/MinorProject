const mysql = require('mysql2/promise');
const env = require('../config/env');
const logger = require('../utils/logger');

async function checkDatabase() {
  let connection;
  try {
    connection = await mysql.createConnection({
      host: env.DB_HOST,
      port: env.DB_PORT,
      user: env.DB_USER,
      password: env.DB_PASSWORD,
      database: env.DB_NAME,
    });

    console.log(`Connected to database "${env.DB_NAME}" at ${env.DB_HOST}:${env.DB_PORT}\n`);

    const tables = [
      'admins',
      'vehicles',
      'violations',
      'challans',
      'fines',
      'audit_log',
      'ai_events',
      'ai_usage',
      'schema_migrations',
    ];
    console.log('TABLE ROW COUNTS:');
    console.log('------------------------------------');

    for (const table of tables) {
      try {
        const [rows] = await connection.query(`SELECT COUNT(*) AS count FROM \`${table}\``);
        console.log(`- ${table.padEnd(20)} : ${rows[0].count} rows`);
      } catch (err) {
        console.log(`- ${table.padEnd(20)} : Table not found (${err.message})`);
      }
    }
    console.log('------------------------------------');
    console.log('Status: OK\n');
  } catch (err) {
    logger.error('Database check failed: ' + err.message);
    console.error(
      `\n[ERROR] Connection failed: ${err.message}\nEnsure MySQL is running on ${env.DB_HOST}:${env.DB_PORT} and server/.env is configured.\n`
    );
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

if (require.main === module) {
  checkDatabase();
}

module.exports = { checkDatabase };
