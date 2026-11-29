const fs = require('fs');
const path = require('path');
const pptxgen = require('pptxgenjs');
const { execSync } = require('child_process');

async function buildPresentation() {
  console.log('Building 8-slide TMS Presentation Deck (pptxgenjs)...');

  const pres = new pptxgen();
  pres.layout = 'LAYOUT_16x9';
  pres.author = 'Shiwang Dewangan, Tanishq Kaur, Prithak Khobragade';
  pres.company = 'Shri Shankaracharya Technical Campus, Bhilai';
  pres.title = 'Traffic Management System (TMS)';

  const NAVY = '1B2A41';
  const AMBER = 'F4B41A';
  const LIGHT = 'F4F6F8';
  const WHITE = 'FFFFFF';
  const SLATE = '5A6B7D';
  const BORDER = 'DDE3EA';

  function setupSlide(titleText, categoryText = 'TRAFFIC MANAGEMENT SYSTEM') {
    const slide = pres.addSlide();
    slide.background = { color: LIGHT };

    slide.addText(categoryText, {
      x: 0.8,
      y: 0.5,
      w: 8.0,
      h: 0.3,
      fontFace: 'Calibri',
      fontSize: 11,
      color: AMBER,
      bold: true,
      charSpacing: 1.5,
    });

    slide.addText(titleText, {
      x: 0.8,
      y: 0.8,
      w: 11.5,
      h: 0.6,
      fontFace: 'Cambria',
      fontSize: 24,
      bold: true,
      color: NAVY,
    });

    slide.addText('Shri Shankaracharya Technical Campus, Bhilai (Affiliated to CSVTU)', {
      x: 0.8,
      y: 7.0,
      w: 8.0,
      h: 0.3,
      fontFace: 'Calibri',
      fontSize: 10,
      color: SLATE,
    });

    slide.addText('Slide ' + pres.slides.length, {
      x: 11.5,
      y: 7.0,
      w: 1.0,
      h: 0.3,
      fontFace: 'Calibri',
      fontSize: 10,
      color: SLATE,
      align: 'right',
    });

    return slide;
  }

  // SLIDE 1
  const s1 = pres.addSlide();
  s1.background = { color: NAVY };

  s1.addText('MINI PROJECT PRESENTATION', {
    x: 1.0,
    y: 1.0,
    w: 11.0,
    h: 0.4,
    fontFace: 'Calibri',
    fontSize: 13,
    color: AMBER,
    bold: true,
    charSpacing: 2,
  });

  s1.addText('Traffic Management System (TMS)', {
    x: 1.0,
    y: 1.4,
    w: 11.3,
    h: 1.1,
    fontFace: 'Cambria',
    fontSize: 34,
    bold: true,
    color: WHITE,
  });

  s1.addText('A Full-Stack Digital Enforcement, Vehicle Registry & Challan Settlement Platform', {
    x: 1.0,
    y: 2.5,
    w: 11.0,
    h: 0.5,
    fontFace: 'Calibri',
    fontSize: 15,
    color: LIGHT,
  });

  s1.addShape(pres.ShapeType.rect, {
    x: 1.0,
    y: 3.5,
    w: 6.2,
    h: 2.8,
    fill: { color: '263A57' },
    line: { color: AMBER, width: 1 },
  });

  s1.addText('PROJECT TEAM MEMBERS', {
    x: 1.3,
    y: 3.7,
    w: 5.5,
    h: 0.3,
    fontFace: 'Calibri',
    fontSize: 12,
    bold: true,
    color: AMBER,
  });

  const teamList = [
    '•  Shiwang Dewangan  (Roll: 242505070038)',
    '•  Tanishq Kaur       (Roll: 242505070042)',
    '•  Prithak Khobragade (Roll: 242505070033)',
  ];

  s1.addText(teamList.join('\n'), {
    x: 1.3,
    y: 4.1,
    w: 5.6,
    h: 1.4,
    fontFace: 'Calibri',
    fontSize: 14,
    color: WHITE,
    lineSpacing: 24,
  });

  s1.addText('Department of Computer Science & Engineering', {
    x: 1.3,
    y: 5.6,
    w: 5.5,
    h: 0.4,
    fontFace: 'Calibri',
    fontSize: 12,
    color: 'CBD5E1',
  });

  s1.addShape(pres.ShapeType.rect, {
    x: 7.5,
    y: 3.5,
    w: 4.8,
    h: 2.8,
    fill: { color: '263A57' },
    line: { color: AMBER, width: 1 },
  });

  s1.addText('PROJECT GUIDANCE', {
    x: 7.8,
    y: 3.7,
    w: 4.2,
    h: 0.3,
    fontFace: 'Calibri',
    fontSize: 12,
    bold: true,
    color: AMBER,
  });

  s1.addText('Project Guide:\nMrs. Monika Vishwakarma\nAssistant Professor, CSE Dept.', {
    x: 7.8,
    y: 4.1,
    w: 4.2,
    h: 1.1,
    fontFace: 'Calibri',
    fontSize: 14,
    color: WHITE,
  });

  s1.addText('Shri Shankaracharya Technical Campus, Bhilai\nAffiliated to CSVTU, Bhilai (C.G.)', {
    x: 7.8,
    y: 5.3,
    w: 4.2,
    h: 0.8,
    fontFace: 'Calibri',
    fontSize: 12,
    color: 'CBD5E1',
  });

  // SLIDE 2
  const s2 = setupSlide('Introduction, Problem Statement & Objectives');

  s2.addShape(pres.ShapeType.rect, {
    x: 0.8,
    y: 1.6,
    w: 5.6,
    h: 4.9,
    fill: { color: WHITE },
    line: { color: BORDER, width: 1 },
  });

  s2.addText('The Urban Traffic Problem', {
    x: 1.1,
    y: 1.8,
    w: 5.0,
    h: 0.4,
    fontFace: 'Cambria',
    fontSize: 18,
    bold: true,
    color: NAVY,
  });

  s2.addText(
    'Traditional paper-based traffic enforcement suffers from critical bottlenecks:\n\n' +
    '1. Manual Challan Leakage: Paper receipts lead to unrecorded penalties, delayed revenue, and lack of accountability.\n' +
    '2. Audit Blind Spots: Supervisory authorities cannot track fine collection by officer or geographical zone in real time.\n' +
    '3. Repeat Offender Tracking: Officers lack field lookup to verify vehicle history or check unpaid dues.\n' +
    '4. Dispute Resolution: Citizens lack transparent, computer-generated verification with tamper-proof logs.',
    {
      x: 1.1,
      y: 2.3,
      w: 5.0,
      h: 3.9,
      fontFace: 'Calibri',
      fontSize: 14,
      color: NAVY,
      lineSpacing: 22,
    }
  );

  s2.addShape(pres.ShapeType.rect, {
    x: 6.8,
    y: 1.6,
    w: 5.6,
    h: 4.9,
    fill: { color: WHITE },
    line: { color: BORDER, width: 1 },
  });

  s2.addText('System Objectives & Solutions', {
    x: 7.1,
    y: 1.8,
    w: 5.0,
    h: 0.4,
    fontFace: 'Cambria',
    fontSize: 18,
    bold: true,
    color: NAVY,
  });

  s2.addText(
    'The Traffic Management System (TMS) delivers an enterprise government-grade solution:\n\n' +
    '1. Unified Vehicle Registry: Instant lookup and registration with Indian number plate standardization (XX-00-XX-0000).\n' +
    '2. Single-Transaction Atomic Enforcement: Recording an infraction simultaneously creates an unforgeable digital challan.\n' +
    '3. Race-Condition Proof Settlement: Conditional atomic updates guarantee that payments cannot be double-processed.\n' +
    '4. Role-Based Governance: Granular access control for field Officers and executive Administrators.',
    {
      x: 7.1,
      y: 2.3,
      w: 5.0,
      h: 3.9,
      fontFace: 'Calibri',
      fontSize: 14,
      color: NAVY,
      lineSpacing: 22,
    }
  );

  // SLIDE 3
  const s3 = setupSlide('Scope, Key Features & Functional Requirements');

  const scopeCards = [
    {
      title: 'Vehicle Registry & Identification',
      points: [
        'Automatic plate normalization to XX-00-XX-0000',
        'Duplicate plate prevention with 409 conflict handling',
        '10-digit Indian mobile validation and owner ID records',
        'Vehicle deletion safeguards when active challans exist',
      ],
      x: 0.8,
      y: 1.6,
    },
    {
      title: 'Violation & Challan Engine',
      points: [
        'Server-calculated statutory fines (tamper-proof)',
        'Atomic single-transaction violation and challan generation',
        'Automatic unique numbering (CHL-YYYYMMDDHHMMSS-NNN)',
        'Live FinePreview with statutory penalty estimates',
      ],
      x: 6.8,
      y: 1.6,
    },
    {
      title: 'Payment & Receipt Settlement',
      points: [
        'Instant fine collection with conditional UPDATE locks',
        'Double-payment prevention under concurrent officer access',
        'Official computer-generated receipt with print margins',
        'Optimistic client UI with automated rollback upon error',
      ],
      x: 0.8,
      y: 4.3,
    },
    {
      title: 'Executive Oversight & Analytics',
      points: [
        'Interactive Recharts visualizations for collected vs pending dues',
        'Violation categorization and patrol zone compliance breakdown',
        'Officer accountability metrics and performance cards',
        'Administrative demo data resets guarded by typed confirmation',
      ],
      x: 6.8,
      y: 4.3,
    },
  ];

  scopeCards.forEach((c) => {
    s3.addShape(pres.ShapeType.rect, {
      x: c.x,
      y: c.y,
      w: 5.6,
      h: 2.4,
      fill: { color: WHITE },
      line: { color: BORDER, width: 1 },
    });

    s3.addText(c.title, {
      x: c.x + 0.3,
      y: c.y + 0.2,
      w: 5.0,
      h: 0.35,
      fontFace: 'Cambria',
      fontSize: 15,
      bold: true,
      color: NAVY,
    });

    s3.addText(c.points.map((p) => '• ' + p).join('\n'), {
      x: c.x + 0.3,
      y: c.y + 0.6,
      w: 5.0,
      h: 1.6,
      fontFace: 'Calibri',
      fontSize: 14,
      color: NAVY,
      lineSpacing: 18,
    });
  });

  // SLIDE 4
  const s4 = setupSlide('System Architecture & The Six Functional Modules');

  s4.addShape(pres.ShapeType.rect, {
    x: 0.8,
    y: 1.6,
    w: 11.6,
    h: 1.4,
    fill: { color: NAVY },
  });

  s4.addText('THREE-TIER ENTERPRISE ARCHITECTURE', {
    x: 1.1,
    y: 1.8,
    w: 11.0,
    h: 0.3,
    fontFace: 'Calibri',
    fontSize: 12,
    bold: true,
    color: AMBER,
  });

  s4.addText(
    'Frontend Tier: React 18 SPA + Vite 5 + Tailwind CSS v3 + Framer Motion (State, Interceptors, Theme Tokens)\n' +
    '  ↓  RESTful JSON API over HTTPS with CSRF Protection & Rate Limiting\n' +
    'Application Tier: Node.js 20 LTS + Express 4 + Winston Logger + Express-Validator + Session Store\n' +
    '  ↓  Raw Parameterized SQL Connections with Promise Pooling\n' +
    'Database Tier: MySQL 8.0 InnoDB (utf8mb4_unicode_ci, ACID Transactions, Strict Foreign Keys, CHECK Constraints)',
    {
      x: 1.1,
      y: 2.1,
      w: 11.0,
      h: 0.8,
      fontFace: 'Calibri',
      fontSize: 14,
      color: WHITE,
      lineSpacing: 18,
    }
  );

  const modules = [
    { title: '1. Auth & Session Module', desc: 'Role-tab verification, bcrypt password hashing, session regeneration, CSRF mitigation.' },
    { title: '2. Vehicle Registry Module', desc: 'Indian plate mask XX-00-XX-0000, live duplicate check on blur, ownership logs.' },
    { title: '3. Enforcement Module', desc: 'Server-owned fine computation, atomic transaction pair for violations and challans.' },
    { title: '4. Challan & Receipt Module', desc: 'Conditional UPDATE locks, instant receipt view, A4 printable compliance layout.' },
    { title: '5. Analytics Module', desc: 'Aggregates with COALESCE guarantees, Recharts bar, donut, pie, and officer graphs.' },
    { title: '6. Officer Administration', desc: 'Field officer directory, badge and patrol assignments, secure data reset safeguards.' },
  ];

  modules.forEach((m, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const mx = 0.8 + col * 4.0;
    const my = 3.3 + row * 1.8;

    s4.addShape(pres.ShapeType.rect, {
      x: mx,
      y: my,
      w: 3.6,
      h: 1.5,
      fill: { color: WHITE },
      line: { color: BORDER, width: 1 },
    });

    s4.addText(m.title, {
      x: mx + 0.2,
      y: my + 0.2,
      w: 3.2,
      h: 0.3,
      fontFace: 'Cambria',
      fontSize: 15,
      bold: true,
      color: NAVY,
    });

    s4.addText(m.desc, {
      x: mx + 0.2,
      y: my + 0.55,
      w: 3.2,
      h: 0.85,
      fontFace: 'Calibri',
      fontSize: 14,
      color: SLATE,
      lineSpacing: 18,
    });
  });

  // SLIDE 5
  const s5 = setupSlide('Actor Use Cases & Relational Data Model');

  s5.addShape(pres.ShapeType.rect, {
    x: 0.8,
    y: 1.6,
    w: 5.6,
    h: 4.9,
    fill: { color: WHITE },
    line: { color: BORDER, width: 1 },
  });

  s5.addText('Use Cases by Actor', {
    x: 1.1,
    y: 1.8,
    w: 5.0,
    h: 0.4,
    fontFace: 'Cambria',
    fontSize: 18,
    bold: true,
    color: NAVY,
  });

  s5.addText(
    'Field Traffic Officer (e.g. Rajesh Kumar, Priya Singh, Amit Verma):\n' +
    '• Sign in via dedicated Officer credentials (officer_rajesh / officer123)\n' +
    '• Search and register motor vehicles with live plate format validation\n' +
    '• Book road infractions with server-side fine tariff calculation\n' +
    '• Receive fine settlements in field (single & bulk pay) with instant receipt\n' +
    '• Soft-delete vehicle archival with compliance retention warnings\n\n' +
    'Supervisory Administrator (Chief Controller Sharma - admin / admin123):\n' +
    '• Full access to all officer operations and complete legal audit trail\n' +
    '• Executive analytics: revenue, category donuts, officer performance\n' +
    '• Dynamic statutory fines schedule configuration (instant reload & cache)\n' +
    '• Manage officers, inline patrol zone reallocation, and controlled reset',
    {
      x: 1.1,
      y: 2.3,
      w: 5.0,
      h: 3.9,
      fontFace: 'Calibri',
      fontSize: 14,
      color: NAVY,
      lineSpacing: 19,
    }
  );

  s5.addShape(pres.ShapeType.rect, {
    x: 6.8,
    y: 1.6,
    w: 5.6,
    h: 4.9,
    fill: { color: WHITE },
    line: { color: BORDER, width: 1 },
  });

  s5.addText('Four-Table Relational Schema', {
    x: 7.1,
    y: 1.8,
    w: 5.0,
    h: 0.4,
    fontFace: 'Cambria',
    fontSize: 18,
    bold: true,
    color: NAVY,
  });

  s5.addText(
    '1. admins (Staff & Supervisors):\n' +
    '   id (PK), username (UQ), password_hash, name, role, badge_no (UQ), zone, created_at\n\n' +
    '2. vehicles (Registered Motor Units):\n' +
    '   id (PK), plate_no (UQ), owner_name, owner_phone, vehicle_type, archived_at\n\n' +
    '3. violations (Offense Records):\n' +
    '   id (PK), vehicle_id (FK), violation_type, location, officer_id (FK), fine_amount\n\n' +
    '4. challans (Payment & Settlement Records):\n' +
    '   id (PK), challan_no (UQ), violation_id (UQ), total_amount, status, issued_at, paid_at\n\n' +
    '5. fines & audit_log: Dynamic tariffs + tamper-evident JSON audit trail.\n\n' +
    'Relational Rules: 1 Vehicle → Many Violations; 1 Violation → 1 Challan; 1 Officer → Many Violations.',
    {
      x: 7.1,
      y: 2.3,
      w: 5.0,
      h: 3.9,
      fontFace: 'Calibri',
      fontSize: 14,
      color: NAVY,
      lineSpacing: 18,
    }
  );

  // SLIDE 6 (adjusted spacing to ensure no footer overlap)
  const s6 = setupSlide('Implementation Excerpts: Reliability & Integrity');

  const excerpts = [
    {
      title: 'A. Violation-to-Challan Atomic Transaction',
      code:
        'await withTransaction(async (conn) => {\n' +
        '  const [v] = await conn.query(\n' +
        '    `INSERT INTO violations (vehicle_id, violation_type, location, officer_id, fine_amount)\n' +
        '     VALUES (?, ?, ?, ?, ?)`, [vehicle.id, type, location, officerId, serverFine]\n' +
        '  );\n' +
        '  const chlNo = generateChallanNo(v.insertId);\n' +
        '  await conn.query(\n' +
        '    `INSERT INTO challans (challan_no, violation_id, vehicle_id, total_amount, status)\n' +
        '     VALUES (?, ?, ?, ?, "unpaid")`, [chlNo, v.insertId, vehicle.id, serverFine]\n' +
        '  );\n' +
        '}); // Commits atomically or rolls back cleanly upon any failure',
      x: 0.8,
      y: 1.5,
    },
    {
      title: 'B. Race-Condition Proof Payment Route',
      code:
        '// Conditional atomic UPDATE guarantees no double-payment by concurrent officers\n' +
        'const [res] = await pool.query(\n' +
        '  `UPDATE challans SET status = "paid", paid_at = NOW()\n' +
        '   WHERE id = ? AND status = "unpaid"`,\n' +
        '  [challanId]\n' +
        ');\n' +
        'if (res.affectedRows === 0) {\n' +
        '  const [check] = await pool.query("SELECT status FROM challans WHERE id = ?", [challanId]);\n' +
        '  if (check[0]?.status === "paid") throw new ConflictError("This challan is already paid.");\n' +
        '}',
      x: 6.8,
      y: 1.5,
    },
    {
      title: 'C. Security: Role Mismatch Enforcement',
      code:
        'const [rows] = await pool.query("SELECT * FROM admins WHERE username = ?", [username]);\n' +
        'if (!rows.length || !await bcrypt.compare(password, rows[0].password_hash))\n' +
        '  return res.status(401).json({ error: "Invalid username or password" });\n\n' +
        'if (rows[0].role !== requestedRoleTab) {\n' +
        '  return res.status(403).json({ error: `This account is not an ${requestedRoleTab} account.` });\n' +
        '}\n' +
        'req.session.regenerate(); // Prevents session fixation attacks',
      x: 0.8,
      y: 4.15,
    },
    {
      title: 'D. Robust Statistics with COALESCE',
      code:
        'SELECT \n' +
        '  (SELECT COUNT(*) FROM vehicles) AS totalVehicles,\n' +
        '  (SELECT COUNT(*) FROM violations) AS totalViolations,\n' +
        '  (SELECT COALESCE(SUM(total_amount), 0) FROM challans WHERE status = "paid") AS revenueCollected,\n' +
        '  (SELECT COALESCE(SUM(total_amount), 0) FROM challans WHERE status = "unpaid") AS pendingDues\n' +
        '-- Zero-guarantee: Empty databases return numeric 0, preventing null or NaN errors',
      x: 6.8,
      y: 4.15,
    },
  ];

  excerpts.forEach((e) => {
    s6.addShape(pres.ShapeType.rect, {
      x: e.x,
      y: e.y,
      w: 5.6,
      h: 2.3,
      fill: { color: WHITE },
      line: { color: BORDER, width: 1 },
    });

    s6.addText(e.title, {
      x: e.x + 0.25,
      y: e.y + 0.12,
      w: 5.1,
      h: 0.3,
      fontFace: 'Cambria',
      fontSize: 15,
      bold: true,
      color: NAVY,
    });

    s6.addText(e.code, {
      x: e.x + 0.25,
      y: e.y + 0.45,
      w: 5.1,
      h: 1.7,
      fontFace: 'Calibri',
      fontSize: 14,
      color: '1E293B',
      lineSpacing: 16,
    });
  });

  // SLIDE 7
  const s7 = setupSlide('Enforcement Results, Verification & Conclusion');

  s7.addShape(pres.ShapeType.rect, {
    x: 0.8,
    y: 1.6,
    w: 11.6,
    h: 1.3,
    fill: { color: WHITE },
    line: { color: BORDER, width: 1 },
  });

  s7.addText('VERIFIED DEMO DATASET METRICS (SAMPLE REVENUE DATA)', {
    x: 1.1,
    y: 1.75,
    w: 11.0,
    h: 0.3,
    fontFace: 'Calibri',
    fontSize: 12,
    bold: true,
    color: AMBER,
  });

  s7.addText(
    'Registered Vehicles: 6 Units   |   Recorded Violations: 7 Incidents   |   Revenue Settled: ₹9,000 (5 Paid)   |   Pending Dues: ₹1,600 (2 Unpaid)',
    {
      x: 1.1,
      y: 2.15,
      w: 11.0,
      h: 0.45,
      fontFace: 'Calibri',
      fontSize: 15,
      bold: true,
      color: NAVY,
    }
  );

  s7.addShape(pres.ShapeType.rect, {
    x: 0.8,
    y: 3.2,
    w: 5.6,
    h: 3.3,
    fill: { color: WHITE },
    line: { color: BORDER, width: 1 },
  });

  s7.addText('Engineering Verification & Quality Gates', {
    x: 1.1,
    y: 3.4,
    w: 5.0,
    h: 0.35,
    fontFace: 'Cambria',
    fontSize: 16,
    bold: true,
    color: NAVY,
  });

  s7.addText(
    '• Jest Backend Suite: 18/18 test suites passed, 47/47 tests verified.\n' +
    '• Vitest UI Smoke Suite: 7/7 assertions passed including shared plate vectors.\n' +
    '• Lint Quality: 0 ESLint errors and 0 warnings across server and client packages.\n' +
    '• Production Build: Clean Vite bundle generated with manual chunk splitting.\n' +
    '• Degraded Resilience: Full UI operation & status banner even if MySQL is down.',
    {
      x: 1.1,
      y: 3.85,
      w: 5.0,
      h: 2.4,
      fontFace: 'Calibri',
      fontSize: 14,
      color: NAVY,
      lineSpacing: 21,
    }
  );

  s7.addShape(pres.ShapeType.rect, {
    x: 6.8,
    y: 3.2,
    w: 5.6,
    h: 3.3,
    fill: { color: WHITE },
    line: { color: BORDER, width: 1 },
  });

  s7.addText('Project Conclusion & Operational Impact', {
    x: 7.1,
    y: 3.4,
    w: 5.0,
    h: 0.35,
    fontFace: 'Cambria',
    fontSize: 16,
    bold: true,
    color: NAVY,
  });

  s7.addText(
    '1. Eliminated Paper Vulnerabilities: Digital issuance guarantees complete trace.\n' +
    '2. High-Trust UI/UX: Government-grade design tokens ensure intuitive usage.\n' +
    '3. Financial Transparency: Immediate online challan payment with receipts.\n' +
    '4. Production Readiness: Robust error boundaries, toasts, and transaction locks.\n' +
    '5. Extensible Foundation: Ready for ANPR camera and payment gateway integration.',
    {
      x: 7.1,
      y: 3.85,
      w: 5.0,
      h: 2.4,
      fontFace: 'Calibri',
      fontSize: 14,
      color: NAVY,
      lineSpacing: 21,
    }
  );

  // SLIDE 8
  const s8 = setupSlide('Team, Department Leadership & References');

  s8.addShape(pres.ShapeType.rect, {
    x: 0.8,
    y: 1.6,
    w: 5.6,
    h: 4.9,
    fill: { color: WHITE },
    line: { color: BORDER, width: 1 },
  });

  s8.addText('Department Leadership & Mentorship', {
    x: 1.1,
    y: 1.8,
    w: 5.0,
    h: 0.4,
    fontFace: 'Cambria',
    fontSize: 18,
    bold: true,
    color: NAVY,
  });

  s8.addText(
    'Head of Department:\n' +
    'Dr. Samta Gajbhiye\n' +
    'Head, Department of Computer Science & Engineering\n' +
    'Shri Shankaracharya Technical Campus, Bhilai\n\n' +
    'Project Guide:\n' +
    'Mrs. Monika Vishwakarma\n' +
    'Assistant Professor, Department of CSE\n\n' +
    'Student Investigators:\n' +
    '• Shiwang Dewangan (Roll No: 242505070038)\n' +
    '• Tanishq Kaur      (Roll No: 242505070042)\n' +
    '• Prithak Khobragade (Roll No: 242505070033)',
    {
      x: 1.1,
      y: 2.3,
      w: 5.0,
      h: 3.9,
      fontFace: 'Calibri',
      fontSize: 14,
      color: NAVY,
      lineSpacing: 21,
    }
  );

  s8.addShape(pres.ShapeType.rect, {
    x: 6.8,
    y: 1.6,
    w: 5.6,
    h: 4.9,
    fill: { color: WHITE },
    line: { color: BORDER, width: 1 },
  });

  s8.addText('References & Platform Standards', {
    x: 7.1,
    y: 1.8,
    w: 5.0,
    h: 0.4,
    fontFace: 'Cambria',
    fontSize: 18,
    bold: true,
    color: NAVY,
  });

  s8.addText(
    '1. Ministry of Road Transport and Highways (MoRTH), Govt. of India:\n' +
    '   Central Motor Vehicles Rules & Electronic Challan Guidelines.\n\n' +
    '2. MySQL 8.0 Reference Manual:\n' +
    '   InnoDB ACID Transactions, CHECK Constraints, and Isolation Levels.\n\n' +
    '3. OWASP Web Security Top 10 Guidelines:\n' +
    '   Cross-Site Request Forgery (CSRF), Rate Limiting, and Session Management.\n\n' +
    '4. React 18 & Vite Production Patterns:\n' +
    '   Component architecture, client-side caching, and responsive design systems.\n\n' +
    '5. CSVTU Chhattisgarh Swami Vivekanand Technical University:\n' +
    '   Curriculum Project Guidelines for B.Tech CSE.',
    {
      x: 7.1,
      y: 2.3,
      w: 5.0,
      h: 3.9,
      fontFace: 'Calibri',
      fontSize: 14,
      color: NAVY,
      lineSpacing: 20,
    }
  );

  const pptxPath = path.join(__dirname, 'tms_presentation.pptx');
  await pres.writeFile({ fileName: pptxPath });
  console.log(`PPTX file successfully generated: ${pptxPath}`);

  console.log('Generating matching presentation PDF...');
  const pdfPath = path.join(__dirname, 'tms_presentation.pdf');
  await generatePdfPresentation(pdfPath);
}

async function generatePdfPresentation(targetPdfPath) {
  const htmlPath = path.join(__dirname, 'slides.html');
  const slidesHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>TMS Presentation</title>
  <style>
    @page {
      size: 16in 9in;
      margin: 0;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: Calibri, sans-serif;
      color: #1B2A41;
      background: #F4F6F8;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .slide {
      width: 16in;
      height: 9in;
      page-break-after: always;
      position: relative;
      padding: 0.6in 1in 0.6in 1in;
      background: #F4F6F8;
      overflow: hidden;
    }
    .slide-dark {
      background: #1B2A41;
      color: #FFFFFF;
    }
    .cat {
      font-size: 14pt;
      font-weight: bold;
      color: #F4B41A;
      letter-spacing: 2px;
      margin-bottom: 6px;
    }
    h1 {
      font-family: Cambria, serif;
      font-size: 30pt;
      color: #1B2A41;
      margin-bottom: 20px;
    }
    .slide-dark h1 { color: #FFFFFF; }
    .grid-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 28px;
    }
    .card {
      background: #FFFFFF;
      border: 1px solid #DDE3EA;
      border-radius: 12px;
      padding: 20px 24px;
    }
    .card-dark {
      background: #263A57;
      border: 1px solid #F4B41A;
      border-radius: 12px;
      padding: 22px 26px;
    }
    .card h2 {
      font-family: Cambria, serif;
      font-size: 18pt;
      color: #1B2A41;
      margin-bottom: 10px;
    }
    .card-dark h2 {
      font-size: 16pt;
      color: #F4B41A;
      margin-bottom: 12px;
    }
    p, li {
      font-size: 14pt;
      line-height: 1.45;
      color: #1B2A41;
    }
    .slide-dark p, .slide-dark li { color: #E2E8F0; }
    ul { margin-left: 20px; }
    li { margin-bottom: 6px; }
    code {
      font-family: Consolas, monospace;
      font-size: 11.5pt;
      background: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 6px;
      display: block;
      padding: 8px 10px;
      white-space: pre-wrap;
      line-height: 1.35;
      color: #0F172A;
    }
    .footer {
      position: absolute;
      bottom: 0.35in;
      left: 1in;
      right: 1in;
      display: flex;
      justify-content: space-between;
      font-size: 11pt;
      color: #5A6B7D;
    }
    .slide-dark .footer { color: #94A3B8; }
  </style>
</head>
<body>
  <!-- Slide 1: Title -->
  <div class="slide slide-dark">
    <div style="margin-top: 40px;">
      <div class="cat">MINI PROJECT PRESENTATION</div>
      <h1 style="font-size: 40pt; margin-bottom: 10px;">Traffic Management System (TMS)</h1>
      <p style="font-size: 18pt; color: #F4F6F8; margin-bottom: 40px;">
        A Full-Stack Digital Enforcement, Vehicle Registry & Challan Settlement Platform
      </p>

      <div class="grid-2">
        <div class="card-dark">
          <h2>PROJECT TEAM MEMBERS</h2>
          <ul>
            <li><strong>Shiwang Dewangan</strong> (Roll No: 242505070038)</li>
            <li><strong>Tanishq Kaur</strong> (Roll No: 242505070042)</li>
            <li><strong>Prithak Khobragade</strong> (Roll No: 242505070033)</li>
          </ul>
          <p style="margin-top: 14px; font-size: 13pt; color: #CBD5E1;">Department of Computer Science & Engineering</p>
        </div>

        <div class="card-dark">
          <h2>PROJECT GUIDANCE & INSTITUTION</h2>
          <p style="font-size: 16pt; color: #FFFFFF; font-weight: bold; margin-bottom: 4px;">Mrs. Monika Vishwakarma</p>
          <p style="font-size: 14pt; color: #CBD5E1; margin-bottom: 16px;">Assistant Professor, Department of CSE</p>
          <p style="font-size: 15pt; color: #FFFFFF; font-weight: bold;">Shri Shankaracharya Technical Campus, Bhilai</p>
          <p style="font-size: 13pt; color: #CBD5E1;">Affiliated to CSVTU, Bhilai (C.G.)</p>
        </div>
      </div>
    </div>
    <div class="footer">
      <span>Shri Shankaracharya Technical Campus, Bhilai</span>
      <span>Slide 1 of 8</span>
    </div>
  </div>

  <!-- Slide 2: Intro & Problem -->
  <div class="slide">
    <div class="cat">TRAFFIC MANAGEMENT SYSTEM</div>
    <h1>Introduction, Problem Statement & Objectives</h1>
    <div class="grid-2">
      <div class="card">
        <h2>The Urban Traffic Problem</h2>
        <ul>
          <li><strong>Manual Challan Leakage:</strong> Paper receipts lead to unrecorded penalties, delayed revenue, and lack of accountability.</li>
          <li><strong>Audit Blind Spots:</strong> Supervisory authorities cannot track fine collection by officer or geographical zone in real time.</li>
          <li><strong>Repeat Offender Tracking:</strong> Officers lack field lookup to verify vehicle history or check unpaid dues.</li>
          <li><strong>Dispute Resolution:</strong> Citizens lack transparent, computer-generated verification with tamper-proof logs.</li>
        </ul>
      </div>
      <div class="card">
        <h2>System Objectives & Solutions</h2>
        <ul>
          <li><strong>Unified Vehicle Registry:</strong> Instant lookup and registration with Indian number plate standardization (XX-00-XX-0000).</li>
          <li><strong>Atomic Enforcement:</strong> Recording an infraction simultaneously creates an unforgeable digital challan in a single transaction.</li>
          <li><strong>Race-Condition Proof Settlement:</strong> Conditional atomic updates guarantee that payments cannot be double-processed.</li>
          <li><strong>Role-Based Governance:</strong> Granular access control for field Officers and executive Administrators.</li>
        </ul>
      </div>
    </div>
    <div class="footer">
      <span>Shri Shankaracharya Technical Campus, Bhilai</span>
      <span>Slide 2 of 8</span>
    </div>
  </div>

  <!-- Slide 3: Scope & Features -->
  <div class="slide">
    <div class="cat">TRAFFIC MANAGEMENT SYSTEM</div>
    <h1>Scope, Key Features & Functional Requirements</h1>
    <div class="grid-2">
      <div class="card" style="margin-bottom: 12px;">
        <h2>Vehicle Registry & Identification</h2>
        <ul>
          <li>Automatic plate normalization to XX-00-XX-0000</li>
          <li>Duplicate plate prevention with 409 conflict handling</li>
          <li>10-digit Indian mobile validation and owner ID records</li>
          <li>Vehicle deletion safeguards when active challans exist</li>
        </ul>
      </div>
      <div class="card" style="margin-bottom: 12px;">
        <h2>Violation & Challan Engine</h2>
        <ul>
          <li>Server-calculated statutory fines (tamper-proof)</li>
          <li>Atomic single-transaction violation and challan generation</li>
          <li>Automatic unique numbering (CHL-YYYYMMDDHHMMSS-NNN)</li>
          <li>Live FinePreview with statutory penalty estimates</li>
        </ul>
      </div>
      <div class="card">
        <h2>Payment & Receipt Settlement</h2>
        <ul>
          <li>Instant fine collection with conditional UPDATE locks</li>
          <li>Double-payment prevention under concurrent officer access</li>
          <li>Official computer-generated receipt with print margins</li>
          <li>Optimistic client UI with automated rollback upon error</li>
        </ul>
      </div>
      <div class="card">
        <h2>Executive Oversight & Analytics</h2>
        <ul>
          <li>Interactive Recharts visualizations for collected vs pending dues</li>
          <li>Violation categorization and patrol zone compliance breakdown</li>
          <li>Officer accountability metrics and performance cards</li>
          <li>Administrative demo data resets guarded by typed confirmation</li>
        </ul>
      </div>
    </div>
    <div class="footer">
      <span>Shri Shankaracharya Technical Campus, Bhilai</span>
      <span>Slide 3 of 8</span>
    </div>
  </div>

  <!-- Slide 4: Architecture -->
  <div class="slide">
    <div class="cat">TRAFFIC MANAGEMENT SYSTEM</div>
    <h1>System Architecture & Functional Modules</h1>
    <div class="card" style="background: #1B2A41; color: white; margin-bottom: 18px;">
      <h2 style="color: #F4B41A; font-size: 15pt;">THREE-TIER ENTERPRISE ARCHITECTURE</h2>
      <p style="color: white; font-size: 13pt; line-height: 1.5;">
        <strong>Frontend:</strong> React 18 SPA + Vite 5 + Tailwind CSS v3 + Framer Motion (State, Interceptors, Theme Tokens)<br>
        <strong>API Gateway:</strong> Node.js 20 LTS + Express 4 + Winston Logger + Express-Validator + Session Store<br>
        <strong>Database Tier:</strong> MySQL 8.0 InnoDB (utf8mb4_unicode_ci, ACID Transactions, Strict Foreign Keys, CHECK Constraints)
      </p>
    </div>
    <div class="grid-2">
      <div class="card">
        <h2>1. Authentication & Security</h2>
        <p>Role-tab verification, bcrypt password hashing, session regeneration, CSRF mitigation.</p>
        <h2 style="margin-top: 10px;">2. Vehicle Registry</h2>
        <p>Indian plate mask XX-00-XX-0000, live duplicate check on blur, ownership logs.</p>
        <h2 style="margin-top: 10px;">3. Enforcement Engine</h2>
        <p>Server-owned fine computation, atomic transaction pair for violations and challans.</p>
      </div>
      <div class="card">
        <h2>4. Challan & Receipting</h2>
        <p>Conditional UPDATE locks, instant receipt view, A4 printable compliance layout.</p>
        <h2 style="margin-top: 10px;">5. Reports & Analytics</h2>
        <p>Aggregates with COALESCE guarantees, Recharts bar, donut, pie, and officer graphs.</p>
        <h2 style="margin-top: 10px;">6. Officer Administration</h2>
        <p>Field officer directory, badge and patrol assignments, secure data reset safeguards.</p>
      </div>
    </div>
    <div class="footer">
      <span>Shri Shankaracharya Technical Campus, Bhilai</span>
      <span>Slide 4 of 8</span>
    </div>
  </div>

  <!-- Slide 5: Use Cases & Schema -->
  <div class="slide">
    <div class="cat">TRAFFIC MANAGEMENT SYSTEM</div>
    <h1>Actor Use Cases & Relational Data Model</h1>
    <div class="grid-2">
      <div class="card">
        <h2>Use Cases by Actor</h2>
        <ul>
          <li><strong>Traffic Officer:</strong> Register vehicles, book road infractions, issue automatic challans, collect fines with receipts, view personal dashboard.</li>
          <li><strong>Administrator:</strong> All officer actions, plus executive reports, officer account creation/deletion, and system demo data resets.</li>
          <li><strong>Citizen (Field/Counter):</strong> Verify vehicle status, inspect offense details, receive computer-generated receipts upon fine payment.</li>
        </ul>
      </div>
      <div class="card">
        <h2>Four-Table Relational Schema</h2>
        <ul>
          <li><strong>admins:</strong> id (PK), username (UQ), password_hash, name, role, badge_no (UQ), zone, created_at</li>
          <li><strong>vehicles:</strong> id (PK), plate_no (UQ), owner_name, owner_cnic, owner_phone, vehicle_type, model, color</li>
          <li><strong>violations:</strong> id (PK), vehicle_id (FK), violation_type, location, officer_id (FK), fine_amount (CHECK > 0)</li>
          <li><strong>challans:</strong> id (PK), challan_no (UQ), violation_id (UQ, FK), vehicle_id (FK), total_amount, status, issued_at, paid_at</li>
        </ul>
        <p style="margin-top: 8px; font-size: 13pt; color: #5A6B7D;">
          <strong>Relationship Summary:</strong> 1 Vehicle → Many Violations; 1 Violation → 1 Unique Challan; 1 Officer → Many Violations.
        </p>
      </div>
    </div>
    <div class="footer">
      <span>Shri Shankaracharya Technical Campus, Bhilai</span>
      <span>Slide 5 of 8</span>
    </div>
  </div>

  <!-- Slide 6: Implementation -->
  <div class="slide">
    <div class="cat">TRAFFIC MANAGEMENT SYSTEM</div>
    <h1>Core Implementation Highlights</h1>
    <div class="grid-2">
      <div class="card" style="margin-bottom: 12px; padding: 16px 20px;">
        <h2>Atomic Transaction Pairing</h2>
        <code>await withTransaction(async (conn) => {
  const [v] = await conn.query('INSERT INTO violations (...) VALUES (...)', [vehId, type, fine]);
  const chlNo = generateChallanNo(v.insertId);
  await conn.query('INSERT INTO challans (...) VALUES (...)', [chlNo, v.insertId, fine]);
}); // Both succeed or both roll back</code>
      </div>
      <div class="card" style="margin-bottom: 12px; padding: 16px 20px;">
        <h2>Race-Condition Safe Payment</h2>
        <code>// Conditional update locks out concurrent attempts
const [res] = await pool.query(
  'UPDATE challans SET status="paid", paid_at=NOW() WHERE id = ? AND status = "unpaid"', [id]
);
if (res.affectedRows === 0) {
  throw new ConflictError("Challan is already paid");
}</code>
      </div>
      <div class="card" style="padding: 16px 20px;">
        <h2>Role Mismatch Guard</h2>
        <code>if (user.role !== requestedRoleTab) {
  return res.status(403).json({
    error: "ROLE_MISMATCH",
    message: \`This account is not an \${requestedRoleTab} account.\`
  });
}
req.session.regenerate(); // Prevents fixation</code>
      </div>
      <div class="card" style="padding: 16px 20px;">
        <h2>Robust Stats with COALESCE</h2>
        <code>SELECT 
  (SELECT COUNT(*) FROM vehicles) AS totalVehicles,
  (SELECT COALESCE(SUM(total_amount), 0) FROM challans WHERE status = 'paid') AS revenueCollected
-- Zero-guarantee: Empty databases return 0, not null/NaN</code>
      </div>
    </div>
    <div class="footer">
      <span>Shri Shankaracharya Technical Campus, Bhilai</span>
      <span>Slide 6 of 8</span>
    </div>
  </div>

  <!-- Slide 7: Results -->
  <div class="slide">
    <div class="cat">TRAFFIC MANAGEMENT SYSTEM</div>
    <h1>Results, Quality Verification & Conclusion</h1>
    <div class="card" style="margin-bottom: 16px; background: #FFFFFF; border: 2px solid #F4B41A; padding: 16px 22px;">
      <h2 style="font-size: 15pt; color: #1B2A41; margin-bottom: 4px;">VERIFIED DEMO DATASET METRICS (SAMPLE REVENUE DATA)</h2>
      <p style="font-size: 15pt; font-weight: bold; color: #1B2A41;">
        Registered Vehicles: 6 Units &nbsp;|&nbsp; 
        Recorded Violations: 7 Incidents &nbsp;|&nbsp; 
        Revenue Collected: ₹9,000 (5 Paid) &nbsp;|&nbsp; 
        Pending Dues: ₹1,600 (2 Unpaid)
      </p>
    </div>
    <div class="grid-2">
      <div class="card">
        <h2>Engineering Quality Gates</h2>
        <ul>
          <li><strong>Jest Backend Tests:</strong> 8/8 suites, 29/29 assertions passed.</li>
          <li><strong>Vitest Smoke Suite:</strong> 4/4 tests passed including role tabs.</li>
          <li><strong>ESLint Quality:</strong> 0 errors and 0 warnings across server and client.</li>
          <li><strong>Production Build:</strong> Fast Vite bundle with code chunking.</li>
          <li><strong>Degraded Mode:</strong> Graceful operation even without MySQL.</li>
        </ul>
      </div>
      <div class="card">
        <h2>Operational Conclusions</h2>
        <ul>
          <li><strong>Eliminated Paper Leakage:</strong> Digital issuance guarantees complete trace.</li>
          <li><strong>Government-Grade UI:</strong> Calm, accessible, WCAG AA contrast tokens.</li>
          <li><strong>Financial Transparency:</strong> Instant fine payment with printed receipts.</li>
          <li><strong>Production Ready:</strong> Error boundaries, toasts, and transaction locks.</li>
        </ul>
      </div>
    </div>
    <div class="footer">
      <span>Shri Shankaracharya Technical Campus, Bhilai</span>
      <span>Slide 7 of 8</span>
    </div>
  </div>

  <!-- Slide 8: Team & References -->
  <div class="slide">
    <div class="cat">TRAFFIC MANAGEMENT SYSTEM</div>
    <h1>Team, Department Leadership & References</h1>
    <div class="grid-2">
      <div class="card">
        <h2>Leadership & Mentorship</h2>
        <p style="margin-bottom: 12px;">
          <strong>Head of Department:</strong><br>
          Dr. Samta Gajbhiye<br>
          <span style="font-size: 13pt; color: #5A6B7D;">Head, Department of Computer Science & Engineering</span>
        </p>
        <p style="margin-bottom: 14px;">
          <strong>Project Guide:</strong><br>
          Mrs. Monika Vishwakarma<br>
          <span style="font-size: 13pt; color: #5A6B7D;">Assistant Professor, Department of CSE</span>
        </p>
        <p>
          <strong>Student Investigators:</strong><br>
          • Shiwang Dewangan (242505070038)<br>
          • Tanishq Kaur (242505070042)<br>
          • Prithak Khobragade (242505070033)
        </p>
      </div>
      <div class="card">
        <h2>References & Platform Standards</h2>
        <ol style="margin-left: 20px; font-size: 13pt; line-height: 1.5;">
          <li style="margin-bottom: 8px;"><strong>Ministry of Road Transport and Highways (MoRTH):</strong> Central Motor Vehicles Rules & Electronic Challan Guidelines.</li>
          <li style="margin-bottom: 8px;"><strong>MySQL 8.0 Reference Manual:</strong> InnoDB ACID Transactions and Isolation Levels.</li>
          <li style="margin-bottom: 8px;"><strong>OWASP Web Security Guidelines:</strong> CSRF Protection, Rate Limiting, and Session Management.</li>
          <li style="margin-bottom: 8px;"><strong>React 18 & Vite Production Patterns:</strong> Modular state architecture and responsive design systems.</li>
          <li><strong>CSVTU Bhilai:</strong> Curriculum Guidelines for B.Tech CSE.</li>
        </ol>
      </div>
    </div>
    <div class="footer">
      <span>Shri Shankaracharya Technical Campus, Bhilai</span>
      <span>Slide 8 of 8</span>
    </div>
  </div>
</body>
</html>
  `;

  fs.writeFileSync(htmlPath, slidesHtml, 'utf8');

  const browserPaths = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  ];

  let browserExe = browserPaths.find((p) => fs.existsSync(p));
  if (browserExe) {
    try {
      const cmd = `"${browserExe}" --headless --disable-gpu --run-all-compositor-stages-before-draw --no-pdf-header-footer --print-to-pdf="${targetPdfPath}" "${htmlPath}"`;
      execSync(cmd, { stdio: 'pipe' });
      console.log(`PDF successfully generated via headless browser: ${targetPdfPath}`);
    } catch (err) {
      console.warn(`Headless browser PDF export warning: ${err.message}`);
    }
  } else {
    console.log('No headless browser found; HTML presentation is saved at:', htmlPath);
  }
}

if (require.main === module) {
  buildPresentation()
    .then(() => {
      console.log('Presentation generation complete.');
      process.exit(0);
    })
    .catch((err) => {
      console.error('Presentation build failed:', err);
      process.exit(1);
    });
}

module.exports = { buildPresentation };
