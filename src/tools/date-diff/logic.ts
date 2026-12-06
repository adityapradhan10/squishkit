/**
 * Calendar arithmetic on plain dates (no times, no time zones), done in UTC so daylight saving
 * never shifts a day. Months add like a calendar: Jan 31 + 1 month = Feb 28 (or 29).
 */
const DAY = 86_400_000;

export interface Ymd {
  y: number;
  m: number;
  d: number;
}

const toMs = (v: Ymd) => {
  const t = new Date(0);
  t.setUTCFullYear(v.y, v.m - 1, v.d);
  return t.getTime();
};

export function parseIso(s: string): Ymd | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const v = { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) };
  const t = new Date(toMs(v));
  return v.y >= 1 && t.getUTCFullYear() === v.y && t.getUTCMonth() === v.m - 1 && t.getUTCDate() === v.d ? v : null;
}

const fromMs = (ms: number): Ymd => {
  const t = new Date(ms);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
};
export const toIso = (v: Ymd) => `${String(v.y).padStart(4, '0')}-${String(v.m).padStart(2, '0')}-${String(v.d).padStart(2, '0')}`;
const daysInMonth = (y: number, m: number) => fromMs(toMs({ y, m: m + 1, d: 0 })).d;
const addMonths = (v: Ymd, n: number): Ymd => {
  const total = v.y * 12 + (v.m - 1) + n;
  const y = Math.floor(total / 12);
  const m = (total % 12) + 1;
  return { y, m, d: Math.min(v.d, daysInMonth(y, m)) };
};

export interface Difference {
  /** Negative when the end is before the start. */
  sign: 1 | -1;
  years: number;
  months: number;
  days: number;
  totalDays: number;
  weeks: number;
  weekDays: number;
  /** Monday–Friday from the start up to (not including) the end, or including it if asked. */
  businessDays: number;
}

export function difference(a: Ymd, b: Ymd, includeEnd = false): Difference {
  let [from, to] = [a, b];
  let sign: 1 | -1 = 1;
  if (toMs(b) < toMs(a)) {
    [from, to] = [b, a];
    sign = -1;
  }
  // Counting the end day too is the same as ending a day later.
  if (includeEnd) to = fromMs(toMs(to) + DAY);
  // Whole months counted from the start (clamped to month ends, like addTo), then the days left.
  let whole = (to.y - from.y) * 12 + (to.m - from.m);
  if (toMs(addMonths(from, whole)) > toMs(to)) whole--;
  const days = Math.round((toMs(to) - toMs(addMonths(from, whole))) / DAY);
  const years = Math.floor(whole / 12);
  const months = whole % 12;
  const span = Math.round((toMs(to) - toMs(from)) / DAY);
  // Business days: whole weeks give 5 each, then walk the remainder.
  const startDow = new Date(toMs(from)).getUTCDay();
  let business = Math.floor(span / 7) * 5;
  for (let i = 0; i < span % 7; i++) {
    const dow = (startDow + i) % 7;
    if (dow !== 0 && dow !== 6) business++;
  }
  return { sign, years, months, days, totalDays: span, weeks: Math.floor(span / 7), weekDays: span % 7, businessDays: business };
}

export type Unit = 'days' | 'weeks' | 'months' | 'years';

export function addTo(v: Ymd, amount: number, unit: Unit): Ymd | null {
  const n = Math.trunc(amount);
  let out: Ymd;
  if (unit === 'days' || unit === 'weeks') out = fromMs(toMs(v) + n * (unit === 'weeks' ? 7 : 1) * DAY);
  else out = addMonths(v, unit === 'years' ? n * 12 : n);
  return out.y >= 1 && out.y <= 9999 ? out : null;
}

export const weekday = (v: Ymd, tag: string) => new Intl.DateTimeFormat(tag, { weekday: 'long', timeZone: 'UTC' }).format(toMs(v));
export const longDate = (v: Ymd, tag: string) => new Intl.DateTimeFormat(tag, { dateStyle: 'full', timeZone: 'UTC' }).format(toMs(v));
