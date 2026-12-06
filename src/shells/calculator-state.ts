/**
 * Calculator inputs ⇄ URL query, so a calculation can be shared as a link. Pure and DOM-free.
 * Only known fields are read; numbers are validated and clamped; unknown or bad values fall back
 * to the defaults, so a hand-edited link can never break the page.
 */
export type FieldSpec =
  | { readonly kind: 'number'; readonly min?: number; readonly max?: number }
  | { readonly kind: 'choice'; readonly options: readonly string[] }
  | { readonly kind: 'boolean' }
  /** A calendar date as YYYY-MM-DD; '' means "not set". */
  | { readonly kind: 'date' };

export type Specs = Readonly<Record<string, FieldSpec>>;
export type Values<S extends Specs> = { [K in keyof S]: S[K] extends { kind: 'number' } ? number : S[K] extends { kind: 'boolean' } ? boolean : string };

export function readQuery<S extends Specs>(specs: S, defaults: Values<S>, search: string): Values<S> {
  const q = new URLSearchParams(search);
  const out = { ...defaults } as Record<string, unknown>;
  for (const [key, spec] of Object.entries(specs)) {
    const raw = q.get(key);
    if (raw === null) continue;
    if (spec.kind === 'number') {
      const n = Number(raw);
      if (raw.trim() !== '' && Number.isFinite(n)) out[key] = Math.min(spec.max ?? Infinity, Math.max(spec.min ?? -Infinity, n));
    } else if (spec.kind === 'choice') {
      if (spec.options.includes(raw)) out[key] = raw;
    } else if (spec.kind === 'date') {
      if (isIsoDate(raw)) out[key] = raw;
    } else if (raw === '1' || raw === '0') out[key] = raw === '1';
  }
  return out as Values<S>;
}

/** Only values that differ from the defaults go into the link, in a stable order. */
export function writeQuery<S extends Specs>(specs: S, defaults: Values<S>, values: Values<S>): string {
  const q = new URLSearchParams();
  for (const key of Object.keys(specs)) {
    const v = values[key as keyof S] as unknown;
    if (v === defaults[key as keyof S]) continue;
    q.set(key, typeof v === 'boolean' ? (v ? '1' : '0') : String(v));
  }
  const s = q.toString();
  return s ? `?${s}` : '';
}

/** A real calendar date written as YYYY-MM-DD (years 0001–9999). */
export function isIsoDate(s: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  // setUTCFullYear, not Date.UTC: Date.UTC reads years 0–99 as 1900–1999.
  const date = new Date(0);
  date.setUTCFullYear(y, mo - 1, d);
  return y >= 1 && date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}
