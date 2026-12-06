import { describe, expect, it } from 'vitest';
import { maxOf, pushAll } from './array';

describe('array helpers', () => {
  it('maxOf and pushAll handle a million items', () => {
    const big = Array.from({ length: 1_000_000 }, (_, i) => [i % 7]);
    expect(maxOf(big, (r) => r[0]!)).toBe(6);
    expect(maxOf([], (r: number) => r, 3)).toBe(3);
    const out: number[] = [1];
    pushAll(out, new Array<number>(1_000_000).fill(2));
    expect(out.length).toBe(1_000_001);
  });
});
