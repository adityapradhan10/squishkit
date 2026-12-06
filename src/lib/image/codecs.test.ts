import { describe, expect, it } from 'vitest';
import { fitWithin, formatOf } from './codecs';

describe('fitWithin', () => {
  it('scales down keeping the aspect ratio', () => {
    expect(fitWithin(4000, 3000, 1920, 1920)).toEqual({ width: 1920, height: 1440 });
    expect(fitWithin(1000, 4000, 1000, 1000)).toEqual({ width: 250, height: 1000 });
  });
  it('never enlarges', () => {
    expect(fitWithin(800, 600, 1920, 1920)).toEqual({ width: 800, height: 600 });
  });
  it('never returns zero', () => {
    expect(fitWithin(10000, 1, 100, 100)).toEqual({ width: 100, height: 1 });
  });
});

describe('formatOf', () => {
  it('maps writable kinds', () => {
    expect(formatOf('image/jpeg')).toBe('jpeg');
    expect(formatOf('image/gif')).toBeNull();
  });
});
