/** Diceware-style passphrases: words drawn uniformly from the EFF Large Wordlist. */
import { entropyBits, pick, randomInt } from '../../lib/random';
import { effLarge } from './wordlist-eff';

export const separators = { space: ' ', hyphen: '-', dot: '.', underscore: '_', none: '' } as const;
export type Separator = keyof typeof separators;

export interface PassphraseOptions {
  words: number;
  separator: Separator;
  capitalize: boolean;
  /** Appends one random digit to one random word. */
  addDigit: boolean;
}

export const wordCount = effLarge.length;

export function generatePassphrase(o: PassphraseOptions, list: readonly string[] = effLarge): string {
  const words = Array.from({ length: Math.max(1, o.words) }, () => pick(list)).map((w) => (o.capitalize ? w[0]!.toUpperCase() + w.slice(1) : w));
  if (o.addDigit) {
    const i = randomInt(words.length);
    words[i] += String(randomInt(10));
  }
  return words.join(separators[o.separator]);
}

/** Words carry log2(7776) ≈ 12.9 bits each; the digit adds its value and its position. */
export const passphraseBits = (o: PassphraseOptions) => entropyBits(wordCount, o.words) + (o.addDigit ? Math.log2(10) + Math.log2(Math.max(1, o.words)) : 0);
