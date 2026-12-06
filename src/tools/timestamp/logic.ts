/** Unix timestamps ⇄ dates. All formatting uses Intl; nothing depends on the machine's locale. */
export type Unit = 'auto' | 's' | 'ms' | 'us' | 'ns';

export type Parsed = { ok: true; ms: number; unit: Exclude<Unit, 'auto'> | 'date' } | { ok: false; error: 'empty' | 'invalid' | 'range' };

const MAX_MS = 8.64e15;

/** Seconds below 1e11 (until year 5138), then ms, µs and ns by size. */
function guessUnit(n: number): Exclude<Unit, 'auto'> {
  const a = Math.abs(n);
  if (a >= 1e17) return 'ns';
  if (a >= 1e14) return 'us';
  if (a >= 1e11) return 'ms';
  return 's';
}

const PER_MS: Record<Exclude<Unit, 'auto'>, number> = { s: 1e-3, ms: 1, us: 1e3, ns: 1e6 };

export function parseInput(input: string, unit: Unit): Parsed {
  const s = input.trim();
  if (!s) return { ok: false, error: 'empty' };
  if (/^[-+]?\d+(?:\.\d+)?$/.test(s)) {
    const n = Number(s);
    const u = unit === 'auto' ? guessUnit(n) : unit;
    const ms = n / PER_MS[u];
    return Math.abs(ms) > MAX_MS ? { ok: false, error: 'range' } : { ok: true, ms, unit: u };
  }
  const ms = parseIso(s) ?? parseRfc2822(s);
  if (ms === null || !Number.isFinite(ms)) return { ok: false, error: 'invalid' };
  if (Math.abs(ms) > MAX_MS) return { ok: false, error: 'range' };
  return { ok: true, ms, unit: 'date' };
}

/*
 * Date.parse is too forgiving: it rolls 2024-02-30 into March and reads "foo 12" as a year. Only
 * the two documented forms are accepted, and every field is checked against the calendar.
 */

const leap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const daysIn = (y: number, m: number) => [31, leap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1]!;

function valid(y: number, mo: number, d: number, h: number, mi: number, sec: number): boolean {
  return mo >= 1 && mo <= 12 && d >= 1 && d <= daysIn(y, mo) && h <= 23 && mi <= 59 && sec <= 59;
}

/** Milliseconds from fields read as UTC, then shifted by an offset in minutes (null: local time). */
function build(y: number, mo: number, d: number, h: number, mi: number, sec: number, ms: number, offsetMin: number | null): number {
  if (offsetMin === null) {
    const local = new Date(2000, 0, 1, h, mi, sec, ms);
    local.setFullYear(y, mo - 1, d);
    return local.getTime();
  }
  const utc = new Date(Date.UTC(2000, 0, 1, h, mi, sec, ms));
  utc.setUTCFullYear(y, mo - 1, d);
  return utc.getTime() - offsetMin * 60000;
}

function offsetMinutes(z: string | undefined): number | null {
  if (!z) return null;
  if (/^(z|utc|gmt|ut)$/i.test(z)) return 0;
  const m = /^([+-])(\d{2}):?(\d{2})$/.exec(z);
  if (!m || Number(m[2]) > 23 || Number(m[3]) > 59) return Number.NaN;
  return (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3]));
}

const ISO = /^([+-]\d{6}|\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:[.,](\d{1,9}))?)?\s*(Z|[+-]\d{2}(?::?\d{2})?)?)?$/i;

function parseIso(s: string): number | null {
  const m = ISO.exec(s);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const [h, mi, sec] = [Number(m[4] ?? 0), Number(m[5] ?? 0), Number(m[6] ?? 0)];
  if (y === 0 && m[1] === '-000000') return null;
  if (!valid(y, mo, d, h, mi, sec)) return null;
  const ms = m[7] ? Math.floor(Number(`0.${m[7]}`) * 1000) : 0;
  const zone = m[8] && /^[+-]\d{2}$/.test(m[8]) ? `${m[8]}:00` : m[8];
  // As in ECMAScript: a date alone is UTC, a date with a time and no zone is local time.
  const offset = m[4] === undefined ? 0 : offsetMinutes(zone);
  return offset !== null && Number.isNaN(offset) ? null : build(y, mo, d, h, mi, sec, ms, offset);
}

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const RFC2822 = /^(?:(mon|tue|wed|thu|fri|sat|sun),?\s+)?(\d{1,2})\s+([a-z]{3})\s+(\d{4})\s+(\d{2}):(\d{2})(?::(\d{2}))?(?:\s+(gmt|utc|ut|z|[+-]\d{4}))?$/i;

function parseRfc2822(s: string): number | null {
  const m = RFC2822.exec(s);
  if (!m) return null;
  const mo = MONTHS.indexOf(m[3]!.toLowerCase()) + 1;
  const [d, y, h, mi, sec] = [Number(m[2]), Number(m[4]), Number(m[5]), Number(m[6]), Number(m[7] ?? 0)];
  if (!mo || !valid(y, mo, d, h, mi, sec)) return null;
  const offset = offsetMinutes(m[8]);
  if (offset !== null && Number.isNaN(offset)) return null;
  const ms = build(y, mo, d, h, mi, sec, 0, offset);
  if (m[1]) {
    const weekday = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][new Date(build(y, mo, d, 12, 0, 0, 0, 0)).getUTCDay()];
    if (weekday !== m[1].toLowerCase()) return null;
  }
  return ms;
}
