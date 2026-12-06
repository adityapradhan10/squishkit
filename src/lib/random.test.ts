import { describe, expect, it } from 'vitest';
import { entropyBits, randomInt, strengthOf } from './random';

describe('randomInt', () => {
  it('stays in range and covers it roughly evenly', () => {
    const counts = new Array(6).fill(0);
    for (let i = 0; i < 60_000; i++) counts[randomInt(6)]++;
    for (const c of counts) expect(c).toBeGreaterThan(9_000);
    expect(() => randomInt(0)).toThrow();
    expect(randomInt(1)).toBe(0);
  });
  it('entropy and strength bands', () => {
    expect(entropyBits(7776, 6)).toBeCloseTo(77.55, 1);
    expect(entropyBits(1, 10)).toBe(0);
    expect(strengthOf(30)).toBe('weak');
    expect(strengthOf(77)).toBe('strong');
    expect(strengthOf(128)).toBe('veryStrong');
  });
});
