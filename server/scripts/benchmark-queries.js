const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const env = require('../src/config/env');

const BENCH_DB = 'tms_benchmark_tmp';

async function runBenchmark() {
  const conn = await mysql.createConnection({
    host: env.DB_HOST,
    port: env.DB_PORT,
    user: env.DB_USER,
    password: env.DB_PASSWORD,
    multipleStatements: true,
  });

  try {
    console.log(`Creating temporary benchmark database "${BENCH_DB}"...`);
    await conn.query(`DROP DATABASE IF EXISTS \`${BENCH_DB}\``);
    await conn.query(
      `CREATE DATABASE \`${BENCH_DB}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );
    await conn.query(`USE \`${BENCH_DB}\``);

    const migrationsDir = path.resolve(__dirname, '../src/db/migrations');
    const migrationFiles = fs
      .readdirSync(migrationsDir)
      .filter((f) => f.endsWith('.sql'))
      .sort();

    for (const file of migrationFiles) {
      const sql = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
      await conn.query(sql);
    }

    const adminHash = bcrypt.hashSync('bench_pass_123', 10);
    await conn.query(
      `INSERT INTO admins (username, password_hash, name, role, badge_no, zone) VALUES
       ('admin', ?, 'Bench Admin', 'admin', 'ADM-001', 'HQ'),
       ('officer_1', ?, 'Officer One', 'officer', 'OFF-101', 'North Zone'),
       ('officer_2', ?, 'Officer Two', 'officer', 'OFF-102', 'South Zone'),
       ('officer_3', ?, 'Officer Three', 'officer', 'OFF-103', 'Central Zone')`,
      [adminHash, adminHash, adminHash, adminHash]
    );

    const states = ['KA', 'MH', 'DL', 'TN', 'TS', 'UP'];
    const types = ['Car', 'Bike', 'Truck', 'Bus', 'Auto'];
    console.log('Seeding 10,000 vehicles...');
    const t0 = Date.now();
    const BATCH = 1000;
    for (let start = 0; start < 10000; start += BATCH) {
      const rows = [];
      for (let i = start; i < start + BATCH; i++) {
        const st = states[i % states.length];
        const rto = String(10 + (i % 89)).padStart(2, '0');
        const ser =
          String.fromCharCode(65 + (Math.floor(i / 10000) % 26)) +
          String.fromCharCode(65 + (Math.floor(i / 384) % 26));
        const num = String(i % 10000).padStart(4, '0');
        rows.push([
          `${st}-${rto}-${ser}-${num}`,
          `Owner ${i}`,
          `ID${String(i).padStart(10, '0')}`,
          `9${String(100000000 + (i % 899999999))}`,
          types[i % types.length],
          'Model X',
          'White',
        ]);
      }
      await conn.query(
        'INSERT INTO vehicles (plate_no, owner_name, owner_cnic, owner_phone, vehicle_type, vehicle_model, vehicle_color) VALUES ?',
        [rows]
      );
    }
    console.log(`Seeded 10,000 vehicles in ${Date.now() - t0}ms`);

    const violTypes = [
      'Over Speeding',
      'No Seatbelt',
      'Drunk Driving',
      'Wrong Parking',
      'Signal Jump',
      'No Helmet',
    ];
    const finesMap = [1500, 800, 5000, 300, 1000, 500];
    console.log('Seeding 50,000 violations and 50,000 challans...');
    const t1 = Date.now();
    const nowMs = Date.now();
    for (let start = 0; start < 50000; start += BATCH) {
      const vRows = [];
      for (let i = start; i < start + BATCH; i++) {
        const vehId = (i % 10000) + 1;
        const typeIdx = i % violTypes.length;
        const offId = (i % 3) + 2;
        const dt = new Date(nowMs - (i % 90) * 86400000);
        vRows.push([
          vehId,
          violTypes[typeIdx],
          `Junction ${(i % 25) + 1}, North Zone`,
          offId,
          `Officer ${offId - 1}`,
          finesMap[typeIdx],
          dt,
        ]);
      }
      await conn.query(
        'INSERT INTO violations (vehicle_id, violation_type, location, officer_id, officer_name, fine_amount, created_at) VALUES ?',
        [vRows]
      );

      const cRows = [];
      for (let i = start; i < start + BATCH; i++) {
        const violId = i + 1;
        const vehId = (i % 10000) + 1;
        const typeIdx = i % violTypes.length;
        const status = i % 3 === 0 ? 'unpaid' : 'paid';
        const dt = new Date(nowMs - (i % 90) * 86400000);
        cRows.push([
          `CHL-20261130000000-${String(violId).padStart(5, '0')}`,
          violId,
          vehId,
          finesMap[typeIdx],
          status,
          dt,
          status === 'paid' ? dt : null,
        ]);
      }
      await conn.query(
        'INSERT INTO challans (challan_no, violation_id, vehicle_id, total_amount, status, issued_at, paid_at) VALUES ?',
        [cRows]
      );
    }
    await conn.query('ANALYZE TABLE vehicles, violations, challans, admins, fines, audit_log');
    console.log(`Seeded 50,000 violations + 50,000 challans in ${Date.now() - t1}ms\n`);

    const queries = [
      {
        name: 'Vehicles list (active default page 1)',
        sql: 'SELECT id, plate_no, owner_name FROM vehicles WHERE archived_at IS NULL ORDER BY id DESC LIMIT 20 OFFSET 0',
      },
      {
        name: 'Violations list (default created_at desc)',
        sql: `SELECT v.id, veh.plate_no, c.challan_no FROM violations v INNER JOIN vehicles veh ON v.vehicle_id = veh.id LEFT JOIN challans c ON c.violation_id = v.id ORDER BY v.created_at DESC LIMIT 20 OFFSET 0`,
      },
      {
        name: 'Violations filter (type + officer + date range)',
        sql: `SELECT v.id, veh.plate_no FROM violations v INNER JOIN vehicles veh ON v.vehicle_id = veh.id WHERE v.violation_type = 'Over Speeding' AND v.officer_id = 2 AND v.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) ORDER BY v.created_at DESC LIMIT 20`,
      },
      {
        name: 'Challans list (unpaid status page 1)',
        sql: `SELECT c.id, c.challan_no, veh.plate_no FROM challans c INNER JOIN vehicles veh ON c.vehicle_id = veh.id INNER JOIN violations v ON c.violation_id = v.id WHERE c.status = 'unpaid' ORDER BY c.id DESC LIMIT 20 OFFSET 0`,
      },
      {
        name: 'Challans overdue count & filter',
        sql: `SELECT COUNT(*) AS total FROM challans c WHERE c.status = 'unpaid' AND c.issued_at < DATE_SUB(NOW(), INTERVAL 30 DAY)`,
      },
      {
        name: 'Vehicle detail history violations & challans',
        sql: `SELECT v.id, c.challan_no FROM violations v LEFT JOIN challans c ON c.violation_id = v.id WHERE v.vehicle_id = 42 ORDER BY v.id DESC`,
      },
      {
        name: 'Dashboard weekly revenue trend (paid_at)',
        sql: `SELECT COALESCE(SUM(total_amount), 0) AS rev FROM challans WHERE status = 'paid' AND paid_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)`,
      },
      {
        name: 'Dashboard recent activity (paid_at desc)',
        sql: `SELECT id, challan_no, paid_at FROM challans WHERE status = 'paid' AND paid_at IS NOT NULL ORDER BY paid_at DESC LIMIT 5`,
      },
      {
        name: 'Reports revenue by status',
        sql: `SELECT status, COALESCE(SUM(total_amount), 0) AS total, COUNT(*) AS cnt FROM challans c WHERE c.issued_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) GROUP BY status`,
      },
      {
        name: 'Reports violations by type',
        sql: `SELECT violation_type, COUNT(*) AS cnt FROM violations v WHERE v.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY) GROUP BY violation_type`,
      },
    ];

    for (const q of queries) {
      const startNs = process.hrtime.bigint();
      await conn.query(q.sql);
      const elapsedMs = Number(process.hrtime.bigint() - startNs) / 1e6;
      const [explainRows] = await conn.query(`EXPLAIN ${q.sql}`);
      console.log(`[${elapsedMs.toFixed(2)} ms] ${q.name}`);
      for (const row of explainRows) {
        console.log(
          `   table=${row.table} type=${row.type} key=${row.key || 'NONE'} rows=${row.rows} extra=${row.Extra || ''}`
        );
      }
    }
  } finally {
    await conn.query(`DROP DATABASE IF EXISTS \`${BENCH_DB}\``);
    await conn.end();
    console.log(`\nDropped temporary database "${BENCH_DB}".`);
  }
}

runBenchmark().catch((err) => {
  console.error('Benchmark failed:', err.message);
  process.exit(1);
});
