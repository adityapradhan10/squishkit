/** Time-zone helpers shared by the time tools. Intl only; no time-zone data is bundled. */

/** "+05:30" for a time zone at a moment (or "Z" for UTC). */
export function offsetAt(ms: number, timeZone: string): string {
  const part = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' }).formatToParts(ms).find((p) => p.type === 'timeZoneName')?.value ?? 'GMT';
  const m = /GMT([+-]\d\d):?(\d\d)?/.exec(part);
  return m ? `${m[1]}:${m[2] ?? '00'}` : 'Z';
}

/** ISO 8601 in a time zone, e.g. 2024-12-04T15:30:00.000+05:30. */
export function isoIn(ms: number, timeZone: string): string {
  if (timeZone === 'UTC') return new Date(ms).toISOString();
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', fractionalSecondDigits: 3 })
      .formatToParts(ms)
      .map((p) => [p.type, p.value]),
  );
  const year = Number(parts['year']);
  const y = year < 0 || year > 9999 ? `${year < 0 ? '-' : '+'}${String(Math.abs(year)).padStart(6, '0')}` : String(year).padStart(4, '0');
  return `${y}-${parts['month']}-${parts['day']}T${parts['hour']}:${parts['minute']}:${parts['second']}.${parts['fractionalSecond']}${offsetAt(ms, timeZone)}`;
}

/** The largest whole unit for "3 days ago" / "in 2 hours". */
export function relative(ms: number, now: number, tag: string): string {
  const diff = (ms - now) / 1000;
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31536000],
    ['month', 2592000],
    ['week', 604800],
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
    ['second', 1],
  ];
  const rtf = new Intl.RelativeTimeFormat(tag, { numeric: 'auto' });
  for (const [unit, secs] of units) if (Math.abs(diff) >= secs || unit === 'second') return rtf.format(Math.round(diff / secs), unit);
  return '';
}

/** Browsers list some zones under their old IANA names; show the names people know today. */
const RENAMED: Record<string, string> = {
  'Asia/Calcutta': 'Asia/Kolkata',
  'Asia/Katmandu': 'Asia/Kathmandu',
  'Asia/Saigon': 'Asia/Ho_Chi_Minh',
  'Asia/Rangoon': 'Asia/Yangon',
  'Europe/Kiev': 'Europe/Kyiv',
  'America/Godthab': 'America/Nuuk',
  'Atlantic/Faeroe': 'Atlantic/Faroe',
  'Pacific/Truk': 'Pacific/Chuuk',
  'Pacific/Ponape': 'Pacific/Pohnpei',
  'Pacific/Enderbury': 'Pacific/Kanton',
  'America/Buenos_Aires': 'America/Argentina/Buenos_Aires',
  'America/Indianapolis': 'America/Indiana/Indianapolis',
  'America/Louisville': 'America/Kentucky/Louisville',
};

export const modernZone = (zone: string) => RENAMED[zone] ?? zone;

/** Every zone the browser knows, UTC first, modern names, sorted. */
export function listZones(): string[] {
  try {
    const all = new Set(Intl.supportedValuesOf('timeZone').map(modernZone));
    all.delete('UTC');
    return ['UTC', ...[...all].sort()];
  } catch {
    return ['UTC'];
  }
}

/** The viewer's own zone, by its modern name (browser only). */
export const localZone = () => modernZone(Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC');
