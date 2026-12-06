import { describe, expect, it } from 'vitest';
import { generatePassword, lookAlikes, passwordBits, pools, type PasswordOptions } from './logic';

const base: PasswordOptions = { length: 20, use: ['lower', 'upper', 'digits', 'symbols'], avoidLookAlikes: false, exclude: '', requireEach: true };

describe('generatePassword', () => {
  it('has the right length and uses only the chosen sets', () => {
    for (let i = 0; i < 200; i++) {
      const p = generatePassword({ ...base, use: ['lower', 'digits'] });
      expect(p).toHaveLength(20);
      expect(p).toMatch(/^[a-z0-9]+$/);
      expect(p).toMatch(/[a-z]/);
      expect(p).toMatch(/\d/);
    }
  });
  it('honours exclusions and look-alikes', () => {
    for (let i = 0; i < 200; i++) {
      const p = generatePassword({ ...base, avoidLookAlikes: true, exclude: '$%&' });
      for (const c of [...lookAlikes, '$', '%', '&']) expect(p).not.toContain(c);
    }
  });
  it('handles impossible or tiny settings', () => {
    expect(generatePassword({ ...base, use: [] })).toBe('');
    expect(generatePassword({ ...base, use: ['digits'], exclude: '0123456789' })).toBe('');
    expect(generatePassword({ ...base, length: 2 })).toHaveLength(2);
  });
  it('counts entropy from the final pool', () => {
    expect(pools({ use: ['digits'], avoidLookAlikes: true, exclude: '' })[0]).toHaveLength(8);
    expect(passwordBits({ ...base, length: 16, use: ['lower', 'upper', 'digits'] })).toBeCloseTo(16 * Math.log2(62), 5);
  });
});
