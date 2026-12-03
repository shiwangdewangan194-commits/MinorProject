const bcrypt = require('bcryptjs');
const env = require('../config/env');
const logger = require('../utils/logger');
const { generateChallanNo } = require('../utils/challanNo');

const FICTIONAL_STATES = ['KA', 'MH', 'DL', 'TS', 'TN', 'CG', 'GJ', 'RJ', 'UP', 'MP'];
const FICTIONAL_SERIES = ['AB', 'CD', 'EF', 'GH', 'JK', 'LM', 'NP', 'QR', 'ST', 'VW'];
const FICTIONAL_FIRST_NAMES = [
  'Aarav',
  'Diya',
  'Rohan',
  'Meera',
  'Karan',
  'Anjali',
  'Siddharth',
  'Pooja',
  'Arjun',
  'Kavya',
  'Nikhil',
  'Shreya',
  'Vivek',
  'Sneha',
  'Manish',
  'Divya',
  'Pranav',
  'Nisha',
  'Rahul',
  'Aditi',
];
const FICTIONAL_LAST_NAMES = [
  'Sharma',
  'Patel',
  'Deshmukh',
  'Verma',
  'Nair',
  'Kulkarni',
  'Reddy',
  'Joshi',
  'Iyer',
  'Chopra',
  'Bansal',
  'Mehta',
  'Rao',
  'Menon',
  'Tiwari',
];
const VEHICLE_CATALOG = [
  {
    type: 'Car',
    models: ['Honda City', 'Hyundai Creta', 'Maruti Swift', 'Tata Nexon', 'Kia Seltos'],
  },
  { type: 'Bike', models: ['Royal Enfield Classic', 'Honda Activa', 'TVS Apache', 'Bajaj Pulsar'] },
  { type: 'Auto', models: ['Bajaj Compact', 'Piaggio Ape', 'TVS King'] },
  { type: 'Truck', models: ['Tata Prima 4028', 'Ashok Leyland Ecomet', 'Eicher Pro 2049'] },
  { type: 'Bus', models: ['Ashok Leyland Falcon', 'Tata Starbus', 'Volvo 9400'] },
];
const COLORS = ['White', 'Silver', 'Black', 'Blue', 'Red', 'Grey', 'Yellow-Green'];

const ZONE_LOCATIONS = {
  'North Zone': ['Ring Road Jn 4, North Zone', 'Hitech City Cross, North Zone'],
  'South Zone': ['Marine Drive Signal, South Zone', 'SV Road Junction, South Zone'],
  'Central Zone': ['Connaught Circus, Central Zone', 'Expressway Toll Gate, Central Zone'],
  'East Zone': ['Tech Park Junction, East Zone', 'MG Road Metro Signal, East Zone'],
  'West Zone': ['Airport Expressway Plaza, West Zone', 'Central Bus Corridor, West Zone'],
};

const FINE_CATALOG = [
  { type: 'Over Speeding', amount: 1500 },
  { type: 'No Seatbelt', amount: 800 },
  { type: 'Drunk Driving', amount: 5000 },
  { type: 'Wrong Parking', amount: 300 },
  { type: 'Signal Jump', amount: 1000 },
  { type: 'No Helmet', amount: 500 },
];

async function seedData(connection) {
  // Idempotent guard: never duplicate or overwrite existing database records
  const [adminRows] = await connection.query('SELECT COUNT(*) AS count FROM admins');
  if (adminRows[0].count > 0) {
    logger.info('Database already contains records. Skipping seed.');
    return;
  }

  logger.info('Seeding database with fictional college presentation demo dataset...');

  const adminHash = await bcrypt.hash('admin123', env.BCRYPT_ROUNDS);
  const officerHash = await bcrypt.hash('officer123', env.BCRYPT_ROUNDS);

  // 1. Insert 6 Fictional Accounts (1 Admin + 5 Field Officers across 5 Traffic Zones)
  await connection.query(
    `INSERT INTO admins (username, password_hash, name, role, badge_no, zone) VALUES
     ('admin', ?, 'Chief Controller Sharma', 'admin', 'ADM-001', 'Headquarters'),
     ('officer_rajesh', ?, 'Rajesh Kumar', 'officer', 'OFF-101', 'North Zone'),
     ('officer_priya', ?, 'Priya Singh', 'officer', 'OFF-102', 'South Zone'),
     ('officer_amit', ?, 'Amit Verma', 'officer', 'OFF-103', 'Central Zone'),
     ('officer_neha', ?, 'Neha Gupta', 'officer', 'OFF-104', 'East Zone'),
     ('officer_vikram', ?, 'Vikram Deshmukh', 'officer', 'OFF-105', 'West Zone')`,
    [adminHash, officerHash, officerHash, officerHash, officerHash, officerHash]
  );

  const [officerRecords] = await connection.query(
    'SELECT id, username, name, zone FROM admins ORDER BY id'
  );
  const officerMap = {};
  for (const o of officerRecords) {
    officerMap[o.username] = o;
  }
  const fieldOfficers = officerRecords.filter((o) => o.username !== 'admin');

  // 2. Ensure 6 Statutory Fines exist
  try {
    await connection.query(
      `INSERT INTO fines (violation_type, amount, is_active, updated_by) VALUES
       ('Over Speeding', 1500, TRUE, 'system'),
       ('No Seatbelt', 800, TRUE, 'system'),
       ('Drunk Driving', 5000, TRUE, 'system'),
       ('Wrong Parking', 300, TRUE, 'system'),
       ('Signal Jump', 1000, TRUE, 'system'),
       ('No Helmet', 500, TRUE, 'system')
       ON DUPLICATE KEY UPDATE amount = VALUES(amount), is_active = TRUE`
    );
  } catch {
    // Non-fatal if fines table is mocked
  }

  // 3. Insert 105 Fictional Vehicles (5 core demo plates + 100 deterministic synthetic plates)
  const vehiclesData = [
    ['KA-01-AB-1234', 'Ramesh Patel', '1234567890123', '9876543210', 'Car', 'Honda City', 'White'],
    [
      'MH-02-CD-5678',
      'Sunita Rao',
      '2345678901234',
      '9812345678',
      'Bike',
      'Royal Enfield Classic',
      'Black',
    ],
    [
      'DL-03-EF-9012',
      'Vikram Malhotra',
      '3456789012345',
      '9823456789',
      'Car',
      'Hyundai Creta',
      'Silver',
    ],
    [
      'TS-09-GH-3456',
      'Ananya Deshmukh',
      '4567890123456',
      '9834567890',
      'Auto',
      'Bajaj Compact',
      'Yellow-Green',
    ],
    [
      'TN-05-JK-7890',
      'Karthik Raman',
      '5678901234567',
      '9845678901',
      'Truck',
      'Tata Prima 4028',
      'Blue',
    ],
  ];

  for (let i = 0; i < 100; i++) {
    const state = FICTIONAL_STATES[i % FICTIONAL_STATES.length];
    const rto = String(10 + (i % 45)).padStart(2, '0');
    const series = FICTIONAL_SERIES[(i * 3) % FICTIONAL_SERIES.length];
    const num = String(1100 + i * 73)
      .slice(0, 4)
      .padStart(4, '0');
    const plate = `${state}-${rto}-${series}-${num}`;
    const owner = `${FICTIONAL_FIRST_NAMES[i % FICTIONAL_FIRST_NAMES.length]} ${FICTIONAL_LAST_NAMES[(i * 2) % FICTIONAL_LAST_NAMES.length]} (Demo)`;
    const cnic = String(7000000000000 + i * 1234567).slice(0, 13);
    const phone = `98${String(10000000 + i * 7919).slice(0, 8)}`;
    const cat = VEHICLE_CATALOG[i % VEHICLE_CATALOG.length];
    const model = cat.models[i % cat.models.length];
    const color = COLORS[i % COLORS.length];
    vehiclesData.push([plate, owner, cnic, phone, cat.type, model, color]);
  }

  for (const v of vehiclesData) {
    await connection.query(
      `INSERT INTO vehicles (plate_no, owner_name, owner_cnic, owner_phone, vehicle_type, vehicle_model, vehicle_color)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      v
    );
  }

  const [vehicleRecords] = await connection.query('SELECT id, plate_no FROM vehicles ORDER BY id');
  const vehicleMap = {};
  for (const v of vehicleRecords) {
    vehicleMap[v.plate_no] = v.id;
  }

  // Helper to insert a violation + matching challan
  const nowMs = Date.now();
  const hourMs = 3600000;
  const dayMs = 86400000;
  let totalViolationsSeeded = 0;

  async function insertViolationAndChallan({
    vehicleId,
    type,
    location,
    officer,
    fine,
    status,
    issuedAt,
    paidAt = null,
  }) {
    const [vRes] = await connection.query(
      `INSERT INTO violations (vehicle_id, violation_type, location, officer_id, officer_name, fine_amount, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [vehicleId, type, location, officer.id, officer.name, fine, issuedAt]
    );
    const violationId = vRes.insertId;
    const challanNo = generateChallanNo(violationId, issuedAt);
    await connection.query(
      `INSERT INTO challans (challan_no, violation_id, vehicle_id, total_amount, status, issued_at, paid_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [challanNo, violationId, vehicleId, fine, status, issuedAt, paidAt]
    );
    totalViolationsSeeded += 1;
    return { violationId, challanNo };
  }

  // 4a. Core presentation records & today's activity (including 24h spike on KA-01-AB-1234)
  const coreSeeds = [
    {
      plate: 'KA-01-AB-1234',
      type: 'Over Speeding',
      location: 'Ring Road Jn 4, North Zone',
      officer: officerMap['officer_rajesh'],
      fine: 1500,
      status: 'paid',
      issuedAt: new Date(nowMs - 1 * hourMs),
      paidAt: new Date(nowMs - 0.5 * hourMs),
    },
    {
      plate: 'KA-01-AB-1234',
      type: 'Signal Jump',
      location: 'Ring Road Jn 4, North Zone',
      officer: officerMap['officer_priya'],
      fine: 1000,
      status: 'paid',
      issuedAt: new Date(nowMs - 3 * hourMs),
      paidAt: new Date(nowMs - 2 * hourMs),
    },
    {
      plate: 'KA-01-AB-1234',
      type: 'No Seatbelt',
      location: 'Hitech City Cross, North Zone',
      officer: officerMap['officer_neha'],
      fine: 800,
      status: 'unpaid',
      issuedAt: new Date(nowMs - 5 * hourMs),
    },
    {
      plate: 'KA-01-AB-1234',
      type: 'Wrong Parking',
      location: 'MG Road Metro Signal, East Zone',
      officer: officerMap['officer_vikram'],
      fine: 300,
      status: 'unpaid',
      issuedAt: new Date(nowMs - 7 * hourMs),
    },
    {
      plate: 'TN-05-JK-7890',
      type: 'Drunk Driving',
      location: 'Expressway Toll Gate, Central Zone',
      officer: officerMap['officer_amit'],
      fine: 5000,
      status: 'unpaid',
      issuedAt: new Date(nowMs - 4 * hourMs),
    },
  ];

  const firstInserted = [];
  for (const item of coreSeeds) {
    const res = await insertViolationAndChallan({
      vehicleId: vehicleMap[item.plate],
      type: item.type,
      location: item.location,
      officer: item.officer,
      fine: item.fine,
      status: item.status,
      issuedAt: item.issuedAt,
      paidAt: item.paidAt || null,
    });
    firstInserted.push(res);
  }

  // 4b. 7-day fleet spike on MH-02-CD-5678 (12 violations over last 6 days)
  const mhId = vehicleMap['MH-02-CD-5678'];
  for (let s = 0; s < 12; s++) {
    const issued = new Date(nowMs - (1 + (s % 5)) * dayMs - s * 1800000);
    const fineSpec = s % 2 === 0 ? FINE_CATALOG[5] : FINE_CATALOG[4]; // No Helmet / Signal Jump
    const paid = s < 7;
    await insertViolationAndChallan({
      vehicleId: mhId,
      type: fineSpec.type,
      location: 'Marine Drive Signal, South Zone',
      officer: officerMap['officer_priya'],
      fine: fineSpec.amount,
      status: paid ? 'paid' : 'unpaid',
      issuedAt: issued,
      paidAt: paid ? new Date(issued.getTime() + 3600000) : null,
    });
  }

  // 4c. Officer daily outlier for officer_rajesh (14 active days with 1/day + 1 outlier day with 20)
  const rajesh = officerMap['officer_rajesh'];
  for (let d = 4; d <= 17; d++) {
    const countForDay = d === 10 ? 20 : 1;
    for (let k = 0; k < countForDay; k++) {
      const issued = new Date(nowMs - d * dayMs - k * 60000);
      const veh = vehicleRecords[(d + k) % vehicleRecords.length];
      await insertViolationAndChallan({
        vehicleId: veh.id,
        type: 'Signal Jump',
        location: 'Hitech City Cross, North Zone',
        officer: rajesh,
        fine: 1000,
        status: 'paid',
        issuedAt: issued,
        paidAt: new Date(issued.getTime() + 1800000),
      });
    }
  }

  // 4d. Zone unpaid concentration in Central Zone (15 challans, 11 unpaid = 73%)
  const amit = officerMap['officer_amit'];
  for (let u = 0; u < 15; u++) {
    const issued = new Date(nowMs - (u + 2) * dayMs);
    const paid = u >= 11;
    const veh = vehicleRecords[(10 + u) % vehicleRecords.length];
    await insertViolationAndChallan({
      vehicleId: veh.id,
      type: u % 3 === 0 ? 'Over Speeding' : 'No Seatbelt',
      location: 'Expressway Toll Gate, Central Zone',
      officer: amit,
      fine: u % 3 === 0 ? 1500 : 800,
      status: paid ? 'paid' : 'unpaid',
      issuedAt: issued,
      paidAt: paid ? new Date(issued.getTime() + 7200000) : null,
    });
  }

  // 4e. Broad historical dataset across all 105 vehicles, 5 zones, and 6 fine types (bringing total >= 160)
  const remaining = Math.max(95, 160 - totalViolationsSeeded);
  for (let i = 0; i < remaining; i++) {
    const veh = vehicleRecords[(i * 7 + 3) % vehicleRecords.length];
    const officer = fieldOfficers[i % fieldOfficers.length];
    const zoneLocs = ZONE_LOCATIONS[officer.zone] || ZONE_LOCATIONS['North Zone'];
    const location = zoneLocs[i % zoneLocs.length];
    const fineSpec = FINE_CATALOG[i % FINE_CATALOG.length];
    // Include some >30 days old unpaid challans for overdue alerts, plus 1-28 day history
    const daysAgo = i % 15 === 0 ? 33 + (i % 10) : 1 + (i % 28);
    const issued = new Date(nowMs - daysAgo * dayMs - (i % 12) * hourMs);
    const isPaid = i % 3 !== 0; // ~67% paid, ~33% unpaid
    await insertViolationAndChallan({
      vehicleId: veh.id,
      type: fineSpec.type,
      location,
      officer,
      fine: fineSpec.amount,
      status: isPaid ? 'paid' : 'unpaid',
      issuedAt: issued,
      paidAt: isPaid ? new Date(issued.getTime() + 86400000 * 0.5) : null,
    });
  }

  // 5. Seed Initial Audit Log Trail
  const adminUser = officerMap['admin'];
  const priya = officerMap['officer_priya'];
  const auditSeed = [
    [
      adminUser.id,
      adminUser.name,
      'SYSTEM_INIT',
      'system',
      'tms-ai',
      JSON.stringify({
        mode: 'ai-enabled',
        vehicles: vehiclesData.length,
        violations: totalViolationsSeeded,
      }),
      '127.0.0.1',
    ],
    [
      rajesh.id,
      rajesh.name,
      'CREATE',
      'vehicle',
      String(vehicleMap['KA-01-AB-1234'] || 1),
      JSON.stringify({ plate_no: 'KA-01-AB-1234', vehicle_type: 'Car' }),
      '127.0.0.1',
    ],
    [
      rajesh.id,
      rajesh.name,
      'CREATE',
      'violation',
      String(firstInserted[0]?.violationId || 1),
      JSON.stringify({
        challan_no: firstInserted[0]?.challanNo || 'CHL-001',
        plate_no: 'KA-01-AB-1234',
        violation_type: 'Over Speeding',
        fine_amount: 1500,
      }),
      '127.0.0.1',
    ],
    [
      priya.id,
      priya.name,
      'PAY',
      'challan',
      '2',
      JSON.stringify({ challan_no: firstInserted[1]?.challanNo || 'CHL-002', amount: 1000 }),
      '127.0.0.1',
    ],
    [
      amit.id,
      amit.name,
      'AI_SUGGESTION_ACCEPTED',
      'violation',
      String(firstInserted[4]?.violationId || 5),
      JSON.stringify({ violation_type: 'Drunk Driving', plate_no: 'TN-05-JK-7890' }),
      '127.0.0.1',
    ],
  ];

  for (const row of auditSeed) {
    await connection.query(
      `INSERT INTO audit_log (actor_id, actor_name, action, entity, entity_id, details, ip)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      row
    );
  }

  // 6. Seed Initial AI Telemetry Events
  try {
    const aiEventsSeed = [
      ['plate_read', rajesh.id, 'accepted', 0.89, null],
      ['plate_read', priya.id, 'accepted', 0.94, null],
      ['plate_read', amit.id, 'edited', 0.76, null],
      ['suggest', priya.id, 'accepted', 0.91, 'Signal Jump'],
      ['suggest', rajesh.id, 'accepted', 0.88, 'No Helmet'],
      ['suggest', amit.id, 'rejected', 0.54, 'Over Speeding'],
      ['summary', adminUser.id, 'accepted', 0.95, null],
      ['chat', adminUser.id, 'accepted', 0.95, null],
      ['chat', rajesh.id, 'accepted', 0.93, null],
    ];
    for (const ev of aiEventsSeed) {
      await connection.query(
        'INSERT INTO ai_events (type, user_id, outcome, confidence, suggested_type) VALUES (?, ?, ?, ?, ?)',
        ev
      );
    }
  } catch {
    // Non-fatal if ai_events table does not exist in minimal mock tests
  }

  logger.info(
    `Demo data seeded successfully (${vehiclesData.length} vehicles, ${totalViolationsSeeded} violations & challans, ${officerRecords.length} accounts).`
  );
}

module.exports = { seedData };
