/**
 * Generates challan number: CHL-YYYYMMDDHHMMSS-NNN
 * NNN = violation id padded to 3 or more digits, using Asia/Kolkata time.
 */
function generateChallanNo(violationId, date = new Date()) {
  // Format in Asia/Kolkata timezone
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(date);
  const getPart = (type) => parts.find((p) => p.type === type)?.value || '00';

  const yyyy = getPart('year');
  const mm = getPart('month');
  const dd = getPart('day');
  let hh = getPart('hour');
  // Handle edge case where hour 24 might appear in some environments
  if (hh === '24') hh = '00';
  const min = getPart('minute');
  const ss = getPart('second');

  const paddedId = String(violationId).padStart(3, '0');
  return `CHL-${yyyy}${mm}${dd}${hh}${min}${ss}-${paddedId}`;
}

module.exports = {
  generateChallanNo,
};
