/**
 * Unbiased random integers from the browser's CSPRNG (crypto.getRandomValues). Plain `x % n`
 * favours small numbers whenever n doesn't divide 2^32, so values from the uneven tail are
 * rejected and drawn again.
 */
export function randomInt(n: number): number {
  if (!Number.isInteger(n) || n < 1 || n > 2 ** 32) throw new RangeError(`randomInt: bad range ${n}`);
  const limit = 2 ** 32 - (2 ** 32 % n);
  const buf = new Uint32Array(1);
  for (;;) {
    crypto.getRandomValues(buf);
    if (buf[0]! < limit) return buf[0]! % n;
  }
}

/** One uniformly chosen item. */
export const pick = <T>(items: readonly T[]): T => items[randomInt(items.length)]!;

/** Bits of entropy of `count` independent uniform choices from `size` options. */
export const entropyBits = (size: number, count: number) => (size > 1 ? count * Math.log2(size) : 0);

export type Strength = 'weak' | 'fair' | 'strong' | 'veryStrong';
/** Rough bands for offline guessing of a random secret (not for human-chosen passwords). */
export const strengthOf = (bits: number): Strength => (bits < 45 ? 'weak' : bits < 64 ? 'fair' : bits < 90 ? 'strong' : 'veryStrong');
