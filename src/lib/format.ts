/** Number formatting helpers. `Intl` only. */
const UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const;

export function formatBytes(bytes: number, tag: string): string {
  let i = 0;
  let v = Math.max(0, bytes);
  while (v >= 1000 && i < UNITS.length - 1) {
    v /= 1000;
    i++;
  }
  return new Intl.NumberFormat(tag, {
    style: 'unit',
    unit: UNITS[i],
    unitDisplay: 'short',
    maximumFractionDigits: i === 0 ? 0 : v < 10 ? 1 : 0,
  }).format(v);
}

/** Signed change as a percentage, e.g. -0.81 → "−81%". */
export function formatPercent(ratio: number, tag: string): string {
  return new Intl.NumberFormat(tag, { style: 'percent', maximumFractionDigits: 0, signDisplay: 'exceptZero' }).format(ratio);
}

export function formatNumber(n: number, tag: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(tag, options).format(n);
}

/** "JPEG, PNG or WebP" in the user's language. */
export function formatList(items: readonly string[], tag: string, type: Intl.ListFormatType = 'disjunction'): string {
  return new Intl.ListFormat(tag, { style: 'short', type }).format(items);
}
