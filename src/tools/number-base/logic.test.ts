import { describe, expect, it } from 'vitest';
import { formatInBase, parseNumber, twosComplement } from './logic';

describe('parseNumber', () => {
  it('reads each base and detects prefixes', () => {
    expect(parseNumber('255', 10)).toEqual({ ok: true, value: 255n, base: 10 });
    expect(parseNumber('ff', 16)).toEqual({ ok: true, value: 255n, base: 16 });
    expect(parseNumber('0xFF', 'auto')).toEqual({ ok: true, value: 255n, base: 16 });
    expect(parseNumber('0b1111_1111', 'auto')).toEqual({ ok: true, value: 255n, base: 2 });
    expect(parseNumber('0o377', 'auto')).toEqual({ ok: true, value: 255n, base: 8 });
    expect(parseNumber('-1 000 000', 10)).toMatchObject({ ok: true, value: -1000000n });
    expect(parseNumber('zz', 36)).toMatchObject({ ok: true, value: 1295n });
  });
  it('handles numbers far beyond 64 bits', () => {
    const r = parseNumber('123456789012345678901234567890', 10);
    expect(r.ok && formatInBase(r.value, 16, false)).toBe('18EE90FF6C373E0EE4E3F0AD2');
  });
  it('reports the bad digit', () => {
    expect(parseNumber('1012', 2)).toEqual({ ok: false, error: 'digit', at: 3 });
    expect(parseNumber('  12g', 16)).toEqual({ ok: false, error: 'digit', at: 4 });
    expect(parseNumber('', 10)).toEqual({ ok: false, error: 'empty' });
    expect(parseNumber('0x', 'auto')).toEqual({ ok: false, error: 'empty' });
  });
});

describe('formatInBase', () => {
  it('groups digits', () => {
    expect(formatInBase(255n, 2, true)).toBe('1111 1111');
    expect(formatInBase(1234567n, 10, true)).toBe('1 234 567');
    expect(formatInBase(-0xabcdefn, 16, true)).toBe('-AB CDEF');
    expect(formatInBase(0n, 2, true)).toBe('0');
  });
});

describe('twosComplement', () => {
  it('uses the smallest width that fits', () => {
    expect(twosComplement(-1n)).toEqual({ bits: 8, binary: '11111111', hex: 'FF' });
    expect(twosComplement(-129n)).toEqual({ bits: 16, binary: '1111111101111111', hex: 'FF7F' });
    expect(twosComplement(5n)).toBeNull();
  });
});

describe('edge cases from review', () => {
  it('separators alone are not zero', () => {
    expect(parseNumber('_', 10)).toEqual({ ok: false, error: 'empty' });
    expect(parseNumber(' , _ ', 'auto')).toEqual({ ok: false, error: 'empty' });
    expect(parseNumber('0x_', 'auto')).toEqual({ ok: false, error: 'empty' });
  });

  it('groups long numbers quickly and correctly', () => {
    expect(formatInBase(1234567n, 10, true)).toBe('1 234 567');
    expect(formatInBase(0xabcdefn, 16, true)).toBe('AB CDEF');
    const t = performance.now();
    const big = formatInBase(10n ** 40000n, 10, true);
    expect(performance.now() - t).toBeLessThan(1000);
    expect(big.startsWith('10 000')).toBe(true);
  });
});
