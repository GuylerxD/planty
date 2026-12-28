// Calendar days are local 'YYYY-MM-DD' strings. Arithmetic runs at UTC noon so DST never shifts a day.
const DAY = 86400000;
const pad = (n) => String(n).padStart(2, '0');

export function todayStr(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

const toUtc = (s) => {
  const [y, m, d] = s.split('-').map(Number);
  return Date.UTC(y, m - 1, d, 12);
};

const fromUtc = (ms) => new Date(ms).toISOString().slice(0, 10);

export function isDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const ms = toUtc(s);
  return !Number.isNaN(ms) && fromUtc(ms) === s;
}

export const addDays = (s, n) => fromUtc(toUtc(s) + n * DAY);
/** Days from a to b (positive when b is later). */
export const diffDays = (a, b) => Math.round((toUtc(b) - toUtc(a)) / DAY);
export const maxDate = (...ds) => ds.filter(Boolean).sort().at(-1) ?? null;

/** 30.12.2026 */
export function formatDate(s) {
  if (!s) return '';
  const [y, m, d] = s.split('-');
  return `${d}.${m}.${y}`;
}

/** 30.12 */
export const formatShort = (s) => (s ? formatDate(s).slice(0, 5) : '');

/** Relative Hebrew label for a day: היום / מחר / בעוד 3 ימים / לפני יומיים */
export function relativeDay(s, today) {
  const n = diffDays(today, s);
  if (n === 0) return 'היום';
  if (n === 1) return 'מחר';
  if (n === 2) return 'בעוד יומיים';
  if (n > 2) return `בעוד ${n} ימים`;
  if (n === -1) return 'אתמול';
  if (n === -2) return 'לפני יומיים';
  return `לפני ${-n} ימים`;
}

export function daysText(n) {
  if (n === 1) return 'יום אחד';
  if (n === 2) return 'יומיים';
  return `${n} ימים`;
}
