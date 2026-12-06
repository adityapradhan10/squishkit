/**
 * Random passwords from chosen character sets, drawn with the browser's CSPRNG. "At least one
 * of each set" is enforced by drawing again (rejection), which keeps every valid password equally
 * likely instead of planting characters at predictable places.
 */
import { entropyBits, randomInt } from '../../lib/random';

export const sets = {
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  digits: '0123456789',
  symbols: '!"#$%&\'()*+,-./:;<=>?@[\\]^_`{|}~',
} as const;
export type SetId = keyof typeof sets;
export const setIds = Object.keys(sets) as SetId[];
/** Characters people confuse when reading or typing a password. */
export const lookAlikes = 'Il1|O0o`\'"';

export interface PasswordOptions {
  length: number;
  use: readonly SetId[];
  avoidLookAlikes: boolean;
  /** Characters never to use (a site that rejects some symbols, say). */
  exclude: string;
  requireEach: boolean;
}

/** The character pools after exclusions; empty pools are dropped. */
export function pools(o: Pick<PasswordOptions, 'use' | 'avoidLookAlikes' | 'exclude'>): string[][] {
  const banned = new Set([...o.exclude, ...(o.avoidLookAlikes ? lookAlikes : '')]);
  return o.use.map((id) => [...sets[id]].filter((c) => !banned.has(c))).filter((p) => p.length > 0);
}

export function generatePassword(o: PasswordOptions): string {
  const ps = pools(o);
  const all = ps.flat();
  if (!all.length || o.length < 1) return '';
  // Requiring each set only makes sense when there is room for one of each.
  const require = o.requireEach && ps.length > 1 && o.length >= ps.length;
  for (;;) {
    let out = '';
    for (let i = 0; i < o.length; i++) out += all[randomInt(all.length)];
    if (!require || ps.every((p) => p.some((c) => out.includes(c)))) return out;
  }
}

/** Entropy in bits of one password with these options (the each-set rule removes very little). */
export const passwordBits = (o: PasswordOptions) => entropyBits(pools(o).flat().length, o.length);
