/**
 * Media times as people type and read them: "1:05.250" (minutes, seconds, milliseconds) or
 * "1:02:05.250" past an hour. Digits and the decimal mark come from `Intl`, so Spanish shows
 * "1:05,250"; parsing accepts either mark and the digits of the site's scripts.
 */

const pad = (n: number, tag: string) => new Intl.NumberFormat(tag, { minimumIntegerDigits: 2, useGrouping: false }).format(n);

/** Seconds as a timecode, rounded to `digits` decimals (0–3). Negative input shows as 0. */
export function formatTimecode(seconds: number, tag: string, digits = 3): string {
  const scale = 10 ** digits;
  const total = Math.round(Math.max(0, seconds) * scale) / scale;
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = new Intl.NumberFormat(tag, {
    minimumIntegerDigits: 2,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    useGrouping: false,
  }).format(total % 60);
  const mm = h > 0 ? pad(m, tag) : new Intl.NumberFormat(tag, { useGrouping: false }).format(m);
  return h > 0 ? `${new Intl.NumberFormat(tag, { useGrouping: false }).format(h)}:${mm}:${s}` : `${mm}:${s}`;
}

/** Arabic-Indic, Persian, Devanagari and full-width digits, mapped to 0–9. */
const DIGIT_BASES = [0x660, 0x6f0, 0x966, 0xff10];

function asciiDigits(text: string): string {
  return text.replace(/[٠-٩۰-۹०-९０-９]/g, (c) => {
    const code = c.charCodeAt(0);
    const base = DIGIT_BASES.find((b) => code >= b && code <= b + 9) ?? code;
    return String(code - base);
  });
}

const TIMECODE = /^(?:(\d+):)??(?:(\d+):)?(\d+(?:\.\d*)?|\.\d+)$/;

/**
 * Reads "65", "65.5", "1:05", "1:05,5" or "1:02:05.250" as seconds. Minutes and seconds after
 * the first field must be below 60. Returns null for anything else.
 */
export function parseTimecode(text: string): number | null {
  const clean = asciiDigits(text.trim())
    .replace(/[٫,]/g, '.')
    .replace(/：/g, ':')
    .replace(/\s+/g, '');
  const m = TIMECODE.exec(clean);
  if (!m) return null;
  const [, hh, mm, ss] = m;
  const h = Number(hh ?? 0);
  const min = Number(mm ?? 0);
  const s = Number(ss);
  const fields = [hh, mm].filter((f) => f !== undefined).length;
  // Only the leading field may run past 59 ("90" seconds, "75:00" minutes).
  if ((fields > 0 && s >= 60) || (hh !== undefined && min >= 60)) return null;
  return h * 3600 + min * 60 + s;
}

/** Why a start–end range can't be cut from media of `duration` seconds, or null when it can. */
export type RangeProblem = 'order' | 'bounds';

/** The shortest range worth cutting: one millisecond, the precision of a typed timecode. */
const MIN_RANGE = 0.001;

export function checkRange(start: number, end: number, duration: number): RangeProblem | null {
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end > duration + MIN_RANGE / 2) return 'bounds';
  return end - start < MIN_RANGE ? 'order' : null;
}
