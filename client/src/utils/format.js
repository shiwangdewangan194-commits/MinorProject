/**
 * Formats integer amount into Indian Rupees (INR) with standard grouping
 * Example: 9000 -> ₹9,000; 100000 -> ₹1,00,000
 */
export function formatINR(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

/**
 * Parses a timestamp coming from the API into a Date.
 * MySQL returns zone-less 'YYYY-MM-DD HH:mm:ss' strings that are in UTC; the browser
 * would otherwise read them as local time and shift them by the viewer's UTC offset.
 */
export function parseServerDate(input) {
  if (input instanceof Date) return input;
  if (typeof input === 'string') {
    const raw = input.trim();
    if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(raw)) {
      return new Date(`${raw.replace(' ', 'T')}Z`);
    }
    return new Date(raw);
  }
  return new Date(input);
}

/**
 * Formats UTC timestamp into Asia/Kolkata timezone
 * Example output: "09 Jul 2026, 6:46 PM"
 */
export function formatDateTime(dateInput) {
  if (!dateInput) return '—';
  const d = parseServerDate(dateInput);
  if (isNaN(d.getTime())) return '—';

  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(d);
}

/**
 * Human readable relative time format (e.g. "2 hours ago")
 */
export function formatRelativeTime(dateInput) {
  if (!dateInput) return '';
  const d = parseServerDate(dateInput);
  const now = new Date();
  const diffSec = Math.floor((now.getTime() - d.getTime()) / 1000);

  if (diffSec < 60) return 'just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays}d ago`;

  return formatDateTime(dateInput);
}

/**
 * Formats a UTC timestamp as a date only in Asia/Kolkata (e.g. "09 Jul 2026")
 */
export function formatDate(dateInput) {
  if (!dateInput) return '—';
  const d = parseServerDate(dateInput);
  if (isNaN(d.getTime())) return '—';

  return new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(d);
}
