const fs = require('fs');
const path = require('path');
const pptxgen = require('pptxgenjs');

async function buildPresentation() {
  console.log('Building 10-slide TMS Presentation Deck (pptxgenjs)...');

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

    slide.addText('Slide ' + pres.slides.length + ' of 10', {
      x: 11.2,
      y: 7.0,
      w: 1.3,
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

  s5.addText('Relational Schema (9 Tables)', {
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
    '• admins & sessions: Staff credentials (officer_rajesh/priya/amit) & session store.\n' +
    '• vehicles: plate_no (UQ), owner info, archived_at soft-delete.\n' +
    '• violations & challans: Linked infractions, status (paid/unpaid).\n' +
    '• fines & audit_log: Dynamic tariffs (₹300–₹5,000) & JSON audit trail.\n' +
    '• ai_usage & ai_events: Atomic monthly cap & officer feedback outcomes.',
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

  // SLIDE 7: AI-Assisted Features
  const sAi1 = setupSlide('AI-Assisted Features', 'TRAFFIC MANAGEMENT SYSTEM • APPLIED AI');

  const aiCards = [
    {
      title: '1. Plate Reader (OCR)',
      desc: 'Scans a plate photo via vision AI, strips EXIF metadata with sharp, validates Indian format XX-00-XX-0000, and pre-fills with a verify badge.',
      x: 0.8,
    },
    {
      title: '2. Violation Suggestion',
      desc: 'Maps an officer field description (3-300 chars) to active categories and previews the authoritative fine fetched from the server fines table.',
      x: 4.75,
    },
    {
      title: '3. Anomaly Detection',
      desc: 'Runs pure statistics across 7/30/90d windows to flag 24h vehicle spikes, officer daily outliers (>3 std dev), and unpaid zones (>50%).',
      x: 8.7,
    },
  ];

  aiCards.forEach((c) => {
    sAi1.addShape(pres.ShapeType.rect, {
      x: c.x,
      y: 1.65,
      w: 3.7,
      h: 3.15,
      fill: { color: WHITE },
      line: { color: BORDER, width: 1 },
    });

    sAi1.addText(c.title, {
      x: c.x + 0.25,
      y: 1.85,
      w: 3.2,
      h: 0.4,
      fontFace: 'Cambria',
      fontSize: 16,
      bold: true,
      color: NAVY,
    });

    sAi1.addText(c.desc, {
      x: c.x + 0.25,
      y: 2.35,
      w: 3.2,
      h: 2.2,
      fontFace: 'Calibri',
      fontSize: 14,
      color: NAVY,
      lineSpacing: 21,
    });
  });

  // Flow Strip
  sAi1.addShape(pres.ShapeType.rect, {
    x: 0.8,
    y: 5.1,
    w: 11.6,
    h: 1.4,
    fill: { color: NAVY },
  });

  sAi1.addText('HUMAN-IN-THE-LOOP ENFORCEMENT WORKFLOW', {
    x: 1.1,
    y: 5.25,
    w: 11.0,
    h: 0.3,
    fontFace: 'Calibri',
    fontSize: 12,
    bold: true,
    color: AMBER,
  });

  const flowSteps = ['1. Photo / Description', '2. AI Suggestion', '3. Officer Confirms', '4. Challan Saved'];
  flowSteps.forEach((label, idx) => {
    const sx = 1.1 + idx * 2.85;
    sAi1.addShape(pres.ShapeType.rect, {
      x: sx,
      y: 5.65,
      w: 2.45,
      h: 0.6,
      fill: { color: idx === 2 ? AMBER : '263A57' },
      line: { color: AMBER, width: 1 },
    });
    sAi1.addText(label, {
      x: sx + 0.05,
      y: 5.75,
      w: 2.35,
      h: 0.4,
      fontFace: 'Calibri',
      fontSize: 14,
      bold: true,
      color: idx === 2 ? NAVY : WHITE,
      align: 'center',
    });
  });

  // SLIDE 8: Responsible AI and Results
  const sAi2 = setupSlide('Responsible AI and Results', 'TRAFFIC MANAGEMENT SYSTEM • GOVERNANCE & EVALUATION');

  sAi2.addShape(pres.ShapeType.rect, {
    x: 0.8,
    y: 1.65,
    w: 5.65,
    h: 4.85,
    fill: { color: WHITE },
    line: { color: BORDER, width: 1 },
  });

  sAi2.addText('Human-in-the-Loop & Privacy', {
    x: 1.1,
    y: 1.85,
    w: 5.05,
    h: 0.4,
    fontFace: 'Cambria',
    fontSize: 18,
    bold: true,
    color: NAVY,
  });

  sAi2.addText(
    '• Advisory Only: AI never writes challans or violations autonomously.\n' +
    '• Server-Owned Fines: Amounts come solely from MySQL fines table.\n' +
    '• Zero Personal Data: Owner name, phone, and CNIC are never sent.\n' +
    '• Hardened Uploads: Magic-byte check, 5 MB & 40 MP caps, EXIF stripped.\n' +
    '• Cost & Secret Control: Per-user rate limits, atomic cap, env API key.',
    {
      x: 1.1,
      y: 2.35,
      w: 5.05,
      h: 3.9,
      fontFace: 'Calibri',
      fontSize: 14,
      color: NAVY,
      lineSpacing: 22,
    }
  );

  sAi2.addShape(pres.ShapeType.rect, {
    x: 6.75,
    y: 1.65,
    w: 5.65,
    h: 4.85,
    fill: { color: WHITE },
    line: { color: BORDER, width: 1 },
  });

  sAi2.addText('Accuracy Evaluation & Verification', {
    x: 7.05,
    y: 1.85,
    w: 5.05,
    h: 0.4,
    fontFace: 'Cambria',
    fontSize: 18,
    bold: true,
    color: NAVY,
  });

  sAi2.addShape(pres.ShapeType.rect, {
    x: 7.05,
    y: 2.35,
    w: 5.05,
    h: 1.5,
    fill: { color: 'FFFBEB' },
    line: { color: AMBER, width: 1.5 },
  });

  sAi2.addText(
    'Pending Live Evaluation (Gemini Smoke Suite)\n' +
    'Live smoke test (ai-smoke.js) awaits AI_API_KEY in server/.env.\n' +
    'Deterministic mock & automated verification suites are 100% verified:',
    {
      x: 7.2,
      y: 2.45,
      w: 4.75,
      h: 1.3,
      fontFace: 'Calibri',
      fontSize: 14,
      color: '78350F',
      lineSpacing: 19,
    }
  );

  sAi2.addTable(
    [
      [
        { text: 'Verification Check', options: { bold: true, color: WHITE, fill: NAVY, fontSize: 14 } },
        { text: 'Result', options: { bold: true, color: WHITE, fill: NAVY, fontSize: 14 } },
      ],
      ['Plate OCR & Violation Suggest (Mock)', 'PASS (Deterministic)'],
      ['Seeded Anomaly Rules (3 Signals)', '3 Flags Generated'],
      ['Atomic Cap (20 Parallel, Cap 10)', '10 OK / 10 429'],
    ],
    {
      x: 7.05,
      y: 4.05,
      w: 5.05,
      colW: [3.35, 1.7],
      fontFace: 'Calibri',
      fontSize: 14,
      color: NAVY,
      border: { pt: 1, color: BORDER },
      fill: { color: 'F8FAFC' },
      rowH: 0.52,
    }
  );

  // SLIDE 9 (was Slide 7)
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
    '• Jest Backend Suite: 21/21 test suites passed, 78/78 tests verified.\n' +
    '• Vitest + axe-core Suite: 12/12 assertions passed with 0 accessibility errors.\n' +
    '• Playwright E2E Flow: Full OCR, suggestion, challan & anomaly path passed.\n' +
    '• Lint & Build Quality: 0 ESLint errors/warnings; clean Vite production bundle.\n' +
    '• Degraded Resilience: Graceful fallback when MySQL or AI key is absent.',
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
    '5. Consented Tuning & Scale: Ready for payment gateways & feedback tuning.',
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
  const namedPptxPath = path.join(__dirname, 'Traffic_Management_System.pptx');
  fs.copyFileSync(pptxPath, namedPptxPath);
  console.log(`PPTX files successfully generated: ${pptxPath} and ${namedPptxPath}`);

  console.log('Generating matching presentation PDF...');
  const pdfPath = path.join(__dirname, 'tms_presentation.pdf');
  await generatePdfPresentation(pdfPath);
  fs.copyFileSync(pdfPath, path.join(__dirname, 'Traffic_Management_System_Deck.pdf'));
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
    .grid-3 {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 24px;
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
      <span>Slide 1 of 10</span>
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
      <span>Slide 2 of 10</span>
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
      <span>Slide 3 of 10</span>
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
      <span>Slide 4 of 10</span>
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
          <li><strong>Traffic Officer (officer_rajesh, officer_priya, officer_amit):</strong> Register vehicles, book road infractions, issue automatic challans, collect fines with receipts, use AI assistance.</li>
          <li><strong>Administrator (Chief Controller Sharma):</strong> All officer actions, plus reports, officer management, AI insights, fines schedule, and resets.</li>
          <li><strong>Citizen (Counter/Receipt):</strong> Verify vehicle status, inspect offense details, receive computer-generated receipts upon settlement.</li>
        </ul>
      </div>
      <div class="card">
        <h2>Relational Schema (9 MySQL Tables)</h2>
        <ul>
          <li><strong>admins &amp; sessions:</strong> Role accounts &amp; MySQL session persistence.</li>
          <li><strong>vehicles:</strong> plate_no (UQ), owner info, archived_at soft delete.</li>
          <li><strong>violations &amp; challans:</strong> Linked offenses &amp; paid/unpaid notices.</li>
          <li><strong>fines &amp; audit_log:</strong> Dynamic tariffs (₹300–₹5,000) &amp; audit trail.</li>
          <li><strong>ai_usage &amp; ai_events:</strong> Atomic monthly cap &amp; AI accuracy feedback.</li>
        </ul>
      </div>
    </div>
    <div class="footer">
      <span>Shri Shankaracharya Technical Campus, Bhilai</span>
      <span>Slide 5 of 10</span>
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
      <span>Slide 6 of 10</span>
    </div>
  </div>

  <!-- Slide 7: AI-Assisted Features -->
  <div class="slide">
    <div class="cat">TRAFFIC MANAGEMENT SYSTEM • APPLIED AI</div>
    <h1>AI-Assisted Features</h1>
    <div class="grid-3" style="margin-bottom: 28px;">
      <div class="card">
        <h2>1. Plate Reader (OCR)</h2>
        <p>Reads vehicle plate photos via vision AI, strips EXIF metadata with sharp, validates Indian XX-00-XX-0000 formatting, and shows a verification badge.</p>
      </div>
      <div class="card">
        <h2>2. Violation Suggestion</h2>
        <p>Maps a 3–300 character incident description to active categories while looking up the authoritative fine strictly from the server fines table.</p>
      </div>
      <div class="card">
        <h2>3. Anomaly Detection</h2>
        <p>Computes pure statistical signals across 7/30/90-day windows for 24h vehicle spikes, officer daily outliers (&gt;3 std dev), and unpaid zones (&gt;50%).</p>
      </div>
    </div>
    <div class="card-dark" style="padding: 20px 26px;">
      <h2 style="font-size: 13pt; margin-bottom: 14px;">HUMAN-IN-THE-LOOP ENFORCEMENT WORKFLOW</h2>
      <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 18px;">
        <div style="border: 1px solid #F4B41A; border-radius: 8px; padding: 12px; text-align: center; font-size: 14pt; font-weight: bold; color: #FFFFFF;">1. Photo / Notes</div>
        <div style="border: 1px solid #F4B41A; border-radius: 8px; padding: 12px; text-align: center; font-size: 14pt; font-weight: bold; color: #FFFFFF;">2. AI Suggestion</div>
        <div style="background: #F4B41A; border-radius: 8px; padding: 12px; text-align: center; font-size: 14pt; font-weight: bold; color: #1B2A41;">3. Officer Confirms</div>
        <div style="border: 1px solid #F4B41A; border-radius: 8px; padding: 12px; text-align: center; font-size: 14pt; font-weight: bold; color: #FFFFFF;">4. Challan Saved</div>
      </div>
    </div>
    <div class="footer">
      <span>Shri Shankaracharya Technical Campus, Bhilai</span>
      <span>Slide 7 of 10</span>
    </div>
  </div>

  <!-- Slide 8: Responsible AI and Results -->
  <div class="slide">
    <div class="cat">TRAFFIC MANAGEMENT SYSTEM • GOVERNANCE &amp; EVALUATION</div>
    <h1>Responsible AI and Results</h1>
    <div class="grid-2">
      <div class="card">
        <h2>Human-in-the-Loop &amp; Privacy</h2>
        <ul>
          <li><strong>Advisory Only:</strong> AI never creates challans or violations autonomously.</li>
          <li><strong>Server-Owned Fines:</strong> Amounts always come from the MySQL fines table.</li>
          <li><strong>Zero Personal Data Sent:</strong> Owner name, phone, and CNIC never leave the server.</li>
          <li><strong>Hardened Uploads:</strong> Magic-byte check, 5 MB &amp; 40 MP caps, EXIF stripped via sharp.</li>
          <li><strong>Cost &amp; Secret Safety:</strong> Per-user rate limits, atomic cap, key kept in server/.env.</li>
        </ul>
      </div>
      <div class="card">
        <h2>Accuracy Evaluation &amp; Test Gates</h2>
        <div style="background: #FFFBEB; border: 1.5px solid #F4B41A; border-radius: 8px; padding: 12px 16px; margin-bottom: 16px;">
          <p style="font-size: 14pt; font-weight: bold; color: #78350F; margin-bottom: 4px;">Pending Live Evaluation (Gemini Smoke Suite)</p>
          <p style="font-size: 14pt; color: #78350F;">Run <code>node server/scripts/ai-smoke.js</code> once a live API key is configured. Deterministic suites verified:</p>
        </div>
        <table style="width: 100%; border-collapse: collapse; font-size: 14pt;">
          <thead>
            <tr style="background: #1B2A41; color: #FFFFFF;">
              <th style="padding: 8px 10px; text-align: left; border: 1px solid #DDE3EA;">Verification Check</th>
              <th style="padding: 8px 10px; text-align: left; border: 1px solid #DDE3EA;">Result</th>
            </tr>
          </thead>
          <tbody>
            <tr><td style="padding: 8px 10px; border: 1px solid #DDE3EA;">Plate OCR &amp; Suggest (Mock)</td><td style="padding: 8px 10px; border: 1px solid #DDE3EA;"><strong>PASS</strong></td></tr>
            <tr><td style="padding: 8px 10px; border: 1px solid #DDE3EA;">Seeded Anomaly Rules (3 Signals)</td><td style="padding: 8px 10px; border: 1px solid #DDE3EA;"><strong>3 Flags</strong></td></tr>
            <tr><td style="padding: 8px 10px; border: 1px solid #DDE3EA;">Atomic Cap (20 Parallel, Cap 10)</td><td style="padding: 8px 10px; border: 1px solid #DDE3EA;"><strong>10 OK / 10 429</strong></td></tr>
          </tbody>
        </table>
      </div>
    </div>
    <div class="footer">
      <span>Shri Shankaracharya Technical Campus, Bhilai</span>
      <span>Slide 8 of 10</span>
    </div>
  </div>

  <!-- Slide 9: Results & Conclusion -->
  <div class="slide">
    <div class="cat">TRAFFIC MANAGEMENT SYSTEM</div>
    <h1>Results, Quality Verification &amp; Conclusion</h1>
    <div class="card" style="margin-bottom: 16px; background: #FFFFFF; border: 2px solid #F4B41A; padding: 16px 22px;">
      <h2 style="font-size: 15pt; color: #1B2A41; margin-bottom: 4px;">VERIFIED DEMO DATASET METRICS (SAMPLE REVENUE DATA)</h2>
      <p style="font-size: 15pt; font-weight: bold; color: #1B2A41;">
        Registered Vehicles: 6 Units &nbsp;|&nbsp; 
        Initial Core Revenue Settled: ₹9,000 &nbsp;|&nbsp; 
        Fines Schedule: 6 Tariffs (₹300 to ₹5,000)
      </p>
    </div>
    <div class="grid-2">
      <div class="card">
        <h2>Engineering Quality Gates</h2>
        <ul>
          <li><strong>Jest Backend Tests:</strong> 21/21 suites, 78/78 tests passed.</li>
          <li><strong>Vitest + axe-core Suite:</strong> 12/12 assertions passed cleanly.</li>
          <li><strong>Playwright E2E Flow:</strong> Full OCR, suggestion &amp; anomaly check passed.</li>
          <li><strong>ESLint &amp; Build:</strong> 0 errors across server and client packages.</li>
          <li><strong>Degraded Resilience:</strong> Graceful fallback if MySQL or AI is offline.</li>
        </ul>
      </div>
      <div class="card">
        <h2>Operational Conclusions</h2>
        <ul>
          <li><strong>Eliminated Paper Leakage:</strong> Digital issuance guarantees complete trace.</li>
          <li><strong>Government-Grade UI:</strong> Calm, accessible WCAG AA contrast tokens.</li>
          <li><strong>Financial Transparency:</strong> Instant fine payment with printed receipts.</li>
          <li><strong>Consented Evolution:</strong> Prepared for payment gateways &amp; consented feedback tuning.</li>
        </ul>
      </div>
    </div>
    <div class="footer">
      <span>Shri Shankaracharya Technical Campus, Bhilai</span>
      <span>Slide 9 of 10</span>
    </div>
  </div>

  <!-- Slide 10: Team & References -->
  <div class="slide">
    <div class="cat">TRAFFIC MANAGEMENT SYSTEM</div>
    <h1>Team, Department Leadership &amp; References</h1>
    <div class="grid-2">
      <div class="card">
        <h2>Leadership &amp; Mentorship</h2>
        <p style="margin-bottom: 12px;">
          <strong>Head of Department:</strong><br>
          Dr. Samta Gajbhiye<br>
          <span style="font-size: 14pt; color: #5A6B7D;">Head, Department of Computer Science &amp; Engineering</span>
        </p>
        <p style="margin-bottom: 14px;">
          <strong>Project Guide:</strong><br>
          Mrs. Monika Vishwakarma<br>
          <span style="font-size: 14pt; color: #5A6B7D;">Assistant Professor, Department of CSE</span>
        </p>
        <p>
          <strong>Student Investigators:</strong><br>
          • Shiwang Dewangan (242505070038)<br>
          • Tanishq Kaur (242505070042)<br>
          • Prithak Khobragade (242505070033)
        </p>
      </div>
      <div class="card">
        <h2>References &amp; Platform Standards</h2>
        <ol style="margin-left: 20px; font-size: 14pt; line-height: 1.5;">
          <li style="margin-bottom: 8px;"><strong>Ministry of Road Transport and Highways (MoRTH):</strong> Central Motor Vehicles Rules &amp; Electronic Challan Guidelines.</li>
          <li style="margin-bottom: 8px;"><strong>MySQL 8.0 Reference Manual:</strong> InnoDB ACID Transactions and Isolation Levels.</li>
          <li style="margin-bottom: 8px;"><strong>OWASP Web Security Guidelines:</strong> CSRF Protection, Rate Limiting, and Session Management.</li>
          <li style="margin-bottom: 8px;"><strong>React 18 &amp; Vite Patterns:</strong> Modular UI architecture and WCAG AA design systems.</li>
          <li><strong>CSVTU Bhilai:</strong> Curriculum Guidelines for B.Tech CSE.</li>
        </ol>
      </div>
    </div>
    <div class="footer">
      <span>Shri Shankaracharya Technical Campus, Bhilai</span>
      <span>Slide 10 of 10</span>
    </div>
  </div>
</body>
</html>
  `;

  fs.writeFileSync(htmlPath, slidesHtml, 'utf8');

  try {
    const { chromium } = require('../node_modules/playwright');
    const browser = await chromium.launch({
      channel: 'msedge',
      headless: true,
      args: ['--disable-gpu', '--no-sandbox'],
    });
    const page = await browser.newPage({ viewport: { width: 1536, height: 864 } });
    await page.goto(`file:///${htmlPath.replace(/\\/g, '/')}`, { waitUntil: 'load' });
    await page.pdf({
      path: targetPdfPath,
      width: '16in',
      height: '9in',
      printBackground: true,
      margin: { top: '0in', right: '0in', bottom: '0in', left: '0in' },
    });
    await browser.close();
    console.log(`PDF successfully generated via Playwright: ${targetPdfPath}`);
  } catch (err) {
    console.warn(`Playwright PDF export warning: ${err.message}`);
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
