/** Whole numbers of any size between bases 2–36, using BigInt. */
const DIGITS = '0123456789abcdefghijklmnopqrstuvwxyz';
const PREFIX: Record<string, number> = { '0x': 16, '0b': 2, '0o': 8 };

export type ParseResult = { ok: true; value: bigint; base: number } | { ok: false; error: 'empty' | 'digit' | 'base'; at?: number };

/**
 * Reads a number in `base`, or detects 0x / 0b / 0o prefixes when base is 'auto' (decimal
 * otherwise). Spaces, underscores and commas between digits are ignored; a leading - is allowed.
 */
export function parseNumber(input: string, base: number | 'auto'): ParseResult {
  let s = input.trim();
  if (!s) return { ok: false, error: 'empty' };
  let at = input.indexOf(s[0] ?? '');
  let negative = false;
  if (s[0] === '-' || s[0] === '+' || s[0] === '−') {
    negative = s[0] !== '+';
    s = s.slice(1);
    at++;
  }
  let b = base === 'auto' ? 10 : base;
  const prefix = PREFIX[s.slice(0, 2).toLowerCase()];
  if (prefix && (base === 'auto' || base === prefix)) {
    b = prefix;
    s = s.slice(2);
    at += 2;
  }
  if (b < 2 || b > 36) return { ok: false, error: 'base' };
  if (!s) return { ok: false, error: 'empty' };
  let value = 0n;
  let digits = 0;
  const big = BigInt(b);
  for (let i = 0; i < s.length; i++) {
    const ch = (s[i] ?? '').toLowerCase();
    if (ch === ' ' || ch === '_' || ch === ',') continue;
    const d = DIGITS.indexOf(ch);
    if (d < 0 || d >= b) return { ok: false, error: 'digit', at: at + i };
    value = value * big + BigInt(d);
    digits++;
  }
  // Separators alone ("_", ", ,") are not the number zero.
  if (!digits) return { ok: false, error: 'empty' };
  return { ok: true, value: negative ? -value : value, base: b };
}

/** Groups digits from the right with spaces (binary/hex by 4, others by 3). */
export function formatInBase(value: bigint, base: number, group: boolean): string {
  const neg = value < 0n;
  let s = (neg ? -value : value).toString(base);
  if (base === 16) s = s.toUpperCase();
  if (group) {
    const size = base === 2 || base === 16 ? 4 : 3;
    // Sliced from the right in one pass (a lookahead regex here took seconds on long numbers).
    const parts: string[] = [];
    for (let end = s.length; end > 0; end -= size) parts.unshift(s.slice(Math.max(0, end - size), end));
    s = parts.join(' ');
  }
  return (neg ? '-' : '') + s;
}

/** Two's complement bits for negative numbers, at the smallest common width that fits. */
export function twosComplement(value: bigint): { bits: number; binary: string; hex: string } | null {
  if (value >= 0n) return null;
  for (const bits of [8, 16, 32, 64, 128]) {
    const min = -(1n << BigInt(bits - 1));
    if (value >= min) {
      const u = (1n << BigInt(bits)) + value;
      return { bits, binary: u.toString(2).padStart(bits, '0'), hex: u.toString(16).toUpperCase().padStart(bits / 4, '0') };
    }
  }
  return null;
}
