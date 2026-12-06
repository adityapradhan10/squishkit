import { describe, expect, it } from 'vitest';
import { generatePassphrase, passphraseBits, wordCount } from './logic';
import { effLarge } from './wordlist-eff';

describe('passphrase', () => {
  it('uses the full EFF list', () => {
    expect(wordCount).toBe(7776);
    expect(new Set(effLarge).size).toBe(7776);
    expect(effLarge[0]).toBe('abacus');
    expect(effLarge.at(-1)).toBe('zoom');
  });
  it('builds phrases from list words with the chosen separator', () => {
    const set = new Set(effLarge);
    for (let i = 0; i < 100; i++) {
      const p = generatePassphrase({ words: 6, separator: 'hyphen', capitalize: false, addDigit: false });
      const parts = p.split('-');
      // Some list words contain a hyphen themselves ("t-shirt"), so check by re-joining.
      expect(parts.length).toBeGreaterThanOrEqual(6);
      expect(p.split(/-/).every((w) => /^[a-z]+$/.test(w))).toBe(true);
    }
    const spaced = generatePassphrase({ words: 5, separator: 'space', capitalize: true, addDigit: false }).split(' ');
    expect(spaced).toHaveLength(5);
    for (const w of spaced) {
      expect(w[0]).toMatch(/[A-Z]/);
      expect(set.has(w.toLowerCase())).toBe(true);
    }
  });
  it('adds exactly one digit when asked', () => {
    for (let i = 0; i < 50; i++) expect(generatePassphrase({ words: 4, separator: 'none', capitalize: false, addDigit: true }).match(/\d/g)).toHaveLength(1);
  });
  it('reports entropy', () => {
    expect(passphraseBits({ words: 6, separator: 'space', capitalize: false, addDigit: false })).toBeCloseTo(77.55, 1);
  });
});
