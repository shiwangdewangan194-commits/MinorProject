const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const { readPlateFromImage, suggestViolation } = require('../src/ai/provider');
const { normalisePlate } = require('../src/utils/plate');

const ALLOWED_TYPES = [
  'Over Speeding',
  'No Seatbelt',
  'Drunk Driving',
  'Wrong Parking',
  'Signal Jump',
  'No Helmet',
];

async function run() {
  const provider = (process.env.AI_PROVIDER || '').trim().toLowerCase();
  const hasKey = Boolean((process.env.AI_API_KEY || '').trim());

  if (provider !== 'gemini' || !hasKey) {
    console.log(
      'AI live smoke test skipped: AI_PROVIDER=gemini and a valid AI_API_KEY must be set in server/.env.'
    );
    process.exit(0);
  }

  const fixturesDir = path.join(__dirname, 'fixtures');
  const plateCases = [
    { name: 'plate:clear', file: 'clear.png', expected: 'KA-01-AB-1234' },
    { name: 'plate:blurred', file: 'blurred.png', expected: 'MH-02-CD-5678 or null' },
    { name: 'plate:no_plate', file: 'no_plate.png', expected: 'null' },
  ];

  const rows = [];

  for (const pc of plateCases) {
    const buf = fs.readFileSync(path.join(fixturesDir, pc.file));
    try {
      const res = await readPlateFromImage(buf, 'image/png');
      let norm = null;
      if (res.rawText) {
        const check = normalisePlate(res.rawText);
        norm = check.valid ? check.plate : null;
      }
      const actual = norm || 'null';
      const passed =
        pc.name === 'plate:clear'
          ? actual === 'KA-01-AB-1234'
          : pc.name === 'plate:no_plate'
            ? actual === 'null'
            : actual === 'MH-02-CD-5678' || actual === 'null';
      rows.push({
        case: pc.name,
        expected: pc.expected,
        actual,
        result: passed ? 'PASS' : 'FAIL',
        confidence: Number(res.confidence || 0).toFixed(2),
      });
    } catch (err) {
      rows.push({
        case: pc.name,
        expected: pc.expected,
        actual: `ERR:${err.code || 'ERROR'}`,
        result: 'FAIL',
        confidence: '0.00',
      });
    }
  }

  const descriptions = JSON.parse(
    fs.readFileSync(path.join(fixturesDir, 'descriptions.json'), 'utf8')
  );

  let suggestPassed = 0;
  for (const item of descriptions) {
    try {
      const res = await suggestViolation(item.description, ALLOWED_TYPES);
      const actual = res.violationType || null;
      const passed = actual === item.expectedType;
      if (passed) suggestPassed++;
      rows.push({
        case: item.case,
        expected: String(item.expectedType),
        actual: String(actual),
        result: passed ? 'PASS' : 'FAIL',
        confidence: Number(res.confidence || 0).toFixed(2),
      });
    } catch (err) {
      rows.push({
        case: item.case,
        expected: String(item.expectedType),
        actual: `ERR:${err.code || 'ERROR'}`,
        result: 'FAIL',
        confidence: '0.00',
      });
    }
  }

  console.table(rows);
  const accuracy = ((suggestPassed / descriptions.length) * 100).toFixed(1);
  console.log(`Suggestion accuracy: ${suggestPassed}/${descriptions.length} (${accuracy}%)`);
}

run().catch((err) => {
  console.error('Smoke test failed:', err.code || 'UNKNOWN');
  process.exit(1);
});
