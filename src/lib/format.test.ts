import { describe, expect, it } from 'vitest';
import { formatBytes, formatPercent } from './format';

describe('formatBytes', () => {
  it('uses decimal units and the locale', () => {
    expect(formatBytes(0, 'en')).toBe('0 byte');
    expect(formatBytes(999, 'en')).toBe('999 byte');
    expect(formatBytes(4_200_000, 'en')).toBe('4.2 MB');
    expect(formatBytes(812_000, 'en')).toBe('812 kB');
    expect(formatBytes(4_200_000, 'es')).toBe('4,2 MB');
  });
});

describe('formatPercent', () => {
  it('is signed', () => {
    expect(formatPercent(-0.81, 'en')).toBe('-81%');
    expect(formatPercent(0.1, 'en')).toBe('+10%');
    expect(formatPercent(0, 'en')).toBe('0%');
  });
});
