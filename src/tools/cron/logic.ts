/**
 * Cron expressions: our own field-by-field check (so errors can name the field in any language),
 * then croner (MIT) for the next run times and cronstrue (MIT) for the sentence.
 * Classic 5 fields, or 6 with seconds first. Day-of-month and day-of-week combine with OR, as in
 * Vixie cron (the cron on most Linux systems).
 */
import { Cron } from 'croner';

export const fieldNames = ['second', 'minute', 'hour', 'dayOfMonth', 'month', 'dayOfWeek'] as const;
export type FieldName = (typeof fieldNames)[number];

const ranges: Record<FieldName, [number, number]> = {
  second: [0, 59],
  minute: [0, 59],
  hour: [0, 23],
  dayOfMonth: [1, 31],
  month: [1, 12],
  dayOfWeek: [0, 7],
};
const monthNames = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const dayNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

export const nicknames: Record<string, string> = {
  '@yearly': '0 0 1 1 *',
  '@annually': '0 0 1 1 *',
  '@monthly': '0 0 1 * *',
  '@weekly': '0 0 * * 0',
  '@daily': '0 0 * * *',
  '@midnight': '0 0 * * *',
  '@hourly': '0 * * * *',
};

export type CheckError = { kind: 'empty' } | { kind: 'reboot' } | { kind: 'count'; count: number } | { kind: 'field'; field: FieldName; value: string };
export type Checked = { ok: true; expr: string; fields: Partial<Record<FieldName, string>>; seconds: boolean } | { ok: false; error: CheckError };

function value(tok: string, field: FieldName): number | null {
  const up = tok.toUpperCase();
  if (field === 'month' && monthNames.includes(up)) return monthNames.indexOf(up) + 1;
  if (field === 'dayOfWeek' && dayNames.includes(up)) return dayNames.indexOf(up);
  if (!/^\d+$/.test(tok)) return null;
  const n = Number(tok);
  const [lo, hi] = ranges[field];
  return n >= lo && n <= hi ? n : null;
}

function validItem(item: string, field: FieldName): boolean {
  const [base = '', step, extra] = item.split('/');
  if (extra !== undefined) return false;
  if (step !== undefined && !(/^\d+$/.test(step) && Number(step) >= 1)) return false;
  if (base === '*') return true;
  if (base === '?') return field === 'dayOfMonth' || field === 'dayOfWeek';
  // L-n (n days before the last) is Quartz-only; croner can't run it, so it isn't offered.
  if (field === 'dayOfMonth' && step === undefined && /^(L|LW|\d{1,2}W)$/i.test(base)) {
    const n = /\d+/.exec(base)?.[0];
    return n === undefined || (Number(n) >= 1 && Number(n) <= 31);
  }
  if (field === 'dayOfWeek' && step === undefined) {
    const m = /^(\w+)(L|#[1-5])$/i.exec(base);
    if (m) return value(m[1]!, field) !== null;
  }
  const range = base.split('-');
  if (range.length > 2) return false;
  const nums = range.map((r) => value(r, field));
  if (nums.some((n) => n === null)) return false;
  return range.length === 1 || nums[0]! <= nums[1]!;
}

export function check(input: string): Checked {
  const raw = input.trim().replace(/\s+/g, ' ');
  if (!raw) return { ok: false, error: { kind: 'empty' } };
  if (raw.toLowerCase() === '@reboot') return { ok: false, error: { kind: 'reboot' } };
  const expr = nicknames[raw.toLowerCase()] ?? raw;
  const parts = expr.split(' ');
  if (parts.length !== 5 && parts.length !== 6) return { ok: false, error: { kind: 'count', count: parts.length } };
  const names = parts.length === 6 ? fieldNames : fieldNames.slice(1);
  const fields: Partial<Record<FieldName, string>> = {};
  for (const [i, part] of parts.entries()) {
    const field = names[i]!;
    const items = part.split(',');
    // LW must stand alone in its field.
    const lonely = items.length === 1 || !items.some((item) => /^LW$/i.test(item));
    if (!lonely || !items.every((item) => item !== '' && validItem(item, field))) return { ok: false, error: { kind: 'field', field, value: part } };
    fields[field] = part;
  }
  return { ok: true, expr, fields, seconds: parts.length === 6 };
}

/** The next `n` run times (as epoch ms) after `from`, in a time zone. Empty if it never runs. */
export function nextRuns(expr: string, timeZone: string, n: number, from: Date): number[] {
  const job = new Cron(expr, { timezone: timeZone, paused: true, mode: '5-or-6-parts' });
  try {
    return job.nextRuns(n, from).map((d) => d.getTime());
  } finally {
    job.stop();
  }
}
