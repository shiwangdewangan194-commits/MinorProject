const bcrypt = require('bcryptjs');
const logger = require('../utils/logger');
const { generateChallanNo } = require('../utils/challanNo');

async function seedData(connection) {
  // Check if admins table is already populated
  const [adminRows] = await connection.query('SELECT COUNT(*) AS count FROM admins');
  if (adminRows[0].count > 0) {
    logger.info('Database already contains records. Skipping seed.');
    return;
  }

  logger.info('Seeding database with initial demo data...');

  const adminHash = bcrypt.hashSync('admin123', 10);
  const officerHash = bcrypt.hashSync('officer123', 10);

  // 1. Insert Admins & Officers
  await connection.query(
    `INSERT INTO admins (username, password_hash, name, role, badge_no, zone) VALUES
     ('admin', ?, 'Chief Controller Sharma', 'admin', 'ADM-001', 'Headquarters'),
     ('officer_rajesh', ?, 'Rajesh Kumar', 'officer', 'OFF-101', 'North Zone'),
     ('officer_priya', ?, 'Priya Singh', 'officer', 'OFF-102', 'South Zone'),
     ('officer_amit', ?, 'Amit Verma', 'officer', 'OFF-103', 'Central Zone')`,
    [adminHash, officerHash, officerHash, officerHash]
  );

  const [officerRecords] = await connection.query('SELECT id, username, name FROM admins ORDER BY id');
  const officerMap = {};
  for (const o of officerRecords) {
    officerMap[o.username] = o;
  }

  // 2. Insert 6 Vehicles
  const vehiclesData = [
    ['KA-01-AB-1234', 'Ramesh Patel', '1234567890123', '9876543210', 'Car', 'Honda City', 'White'],
    ['MH-02-CD-5678', 'Sunita Rao', '2345678901234', '9812345678', 'Bike', 'Royal Enfield Classic', 'Black'],
    ['DL-03-EF-9012', 'Vikram Malhotra', '3456789012345', '9823456789', 'Car', 'Hyundai Creta', 'Silver'],
    ['TS-09-GH-3456', 'Ananya Deshmukh', '4567890123456', '9834567890', 'Auto', 'Bajaj Compact', 'Yellow-Green'],
    ['TN-05-JK-7890', 'Karthik Raman', '5678901234567', '9845678901', 'Truck', 'Tata Prima 4028', 'Blue'],
    ['UP-32-LM-2345', 'Mohd. Zeeshan', '6789012345678', '9856789012', 'Bus', 'Ashok Leyland Falcon', 'Red'],
  ];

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

  // 3. Insert 7 Violations & Matching Challans
  // Fines: Over Speeding (1500), Drunk Driving (5000), Signal Jump (1000), No Helmet (500), No Seatbelt (800)
  // Target totals: 5 Paid = ₹9,000 (1500 + 5000 + 1000 + 1000 + 500), 2 Unpaid = ₹1,600 (800 + 800)
  const violationsSeed = [
    {
      plate: 'KA-01-AB-1234',
      type: 'Over Speeding',
      location: 'Ring Road Jn 4, North Zone',
      officer: officerMap['officer_rajesh'],
      fine: 1500,
      status: 'paid',
      issuedDaysAgo: 5,
      paidDaysAgo: 4,
    },
    {
      plate: 'MH-02-CD-5678',
      type: 'Drunk Driving',
      location: 'Marine Drive Signal, South Zone',
      officer: officerMap['officer_priya'],
      fine: 5000,
      status: 'paid',
      issuedDaysAgo: 4,
      paidDaysAgo: 3,
    },
    {
      plate: 'DL-03-EF-9012',
      type: 'Signal Jump',
      location: 'Connaught Circus, Central Zone',
      officer: officerMap['officer_amit'],
      fine: 1000,
      status: 'paid',
      issuedDaysAgo: 3,
      paidDaysAgo: 2,
    },
    {
      plate: 'TS-09-GH-3456',
      type: 'Signal Jump',
      location: 'Hitech City Cross, North Zone',
      officer: officerMap['officer_rajesh'],
      fine: 1000,
      status: 'paid',
      issuedDaysAgo: 3,
      paidDaysAgo: 1,
    },
    {
      plate: 'MH-02-CD-5678',
      type: 'No Helmet',
      location: 'SV Road Junction, South Zone',
      officer: officerMap['officer_priya'],
      fine: 500,
      status: 'paid',
      issuedDaysAgo: 2,
      paidDaysAgo: 1,
    },
    {
      plate: 'TN-05-JK-7890',
      type: 'No Seatbelt',
      location: 'Expressway Toll Gate, Central Zone',
      officer: officerMap['officer_amit'],
      fine: 800,
      status: 'unpaid',
      issuedDaysAgo: 2,
      paidDaysAgo: null,
    },
    {
      plate: 'UP-32-LM-2345',
      type: 'No Seatbelt',
      location: 'Hazratganj Square, North Zone',
      officer: officerMap['officer_rajesh'],
      fine: 800,
      status: 'unpaid',
      issuedDaysAgo: 1,
      paidDaysAgo: null,
    },
  ];

  for (let i = 0; i < violationsSeed.length; i++) {
    const item = violationsSeed[i];
    const vehicleId = vehicleMap[item.plate];
    const issuedDate = new Date(Date.now() - item.issuedDaysAgo * 86400000);
    const paidDate = item.paidDaysAgo ? new Date(Date.now() - item.paidDaysAgo * 86400000) : null;

    const [vRes] = await connection.query(
      `INSERT INTO violations (vehicle_id, violation_type, location, officer_id, officer_name, fine_amount, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [vehicleId, item.type, item.location, item.officer.id, item.officer.name, item.fine, issuedDate]
    );

    const violationId = vRes.insertId;
    const challanNo = generateChallanNo(violationId, issuedDate);

    await connection.query(
      `INSERT INTO challans (challan_no, violation_id, vehicle_id, total_amount, status, issued_at, paid_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [challanNo, violationId, vehicleId, item.fine, item.status, issuedDate, paidDate]
    );
  }

  logger.info('Demo data seeded successfully (6 vehicles, 7 violations, 4 officers/admins).');
}

module.exports = { seedData };
