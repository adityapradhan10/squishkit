import { describe, expect, it } from 'vitest';
import { checkRange, formatTimecode, parseTimecode } from './timecode';

describe('formatTimecode', () => {
  it('writes minutes, seconds and milliseconds', () => {
    expect(formatTimecode(0, 'en')).toBe('0:00.000');
    expect(formatTimecode(65.25, 'en')).toBe('1:05.250');
    expect(formatTimecode(599.9996, 'en')).toBe('10:00.000');
  });
  it('adds hours past an hour', () => {
    expect(formatTimecode(3725.5, 'en')).toBe('1:02:05.500');
  });
  it('uses the locale’s decimal mark and fewer digits on request', () => {
    expect(formatTimecode(65.25, 'es')).toBe('1:05,250');
    expect(formatTimecode(65.25, 'en', 1)).toBe('1:05.3');
    expect(formatTimecode(65.25, 'en', 0)).toBe('1:05');
    expect(formatTimecode(65.25, 'ar-u-nu-latn')).toBe('1:05.250');
  });
  it('never shows a negative time', () => {
    expect(formatTimecode(-3, 'en')).toBe('0:00.000');
  });
});

describe('parseTimecode', () => {
  it.each([
    ['65', 65],
    ['65.5', 65.5],
    ['.5', 0.5],
    ['1:05', 65],
    ['1:05,25', 65.25],
    ['75:00', 4500],
    ['1:02:05.250', 3725.25],
    [' 0:07 ', 7],
    ['١:٠٥٫٥', 65.5],
    ['१:०५', 65],
    ['１：０５', 65],
  ])('reads %s', (text, seconds) => {
    expect(parseTimecode(text)).toBeCloseTo(seconds, 6);
  });
  it.each(['', 'abc', '1:60', '1:60:00', '1:2:3:4', '-5', '1.2.3', '1:'])('rejects %j', (text) => {
    expect(parseTimecode(text)).toBeNull();
  });
  it('round-trips what it formats', () => {
    for (const s of [0, 1.001, 59.999, 61, 3599.5, 7322.123]) {
      expect(parseTimecode(formatTimecode(s, 'en'))).toBeCloseTo(s, 3);
      expect(parseTimecode(formatTimecode(s, 'es'))).toBeCloseTo(s, 3);
    }
  });
});

describe('checkRange', () => {
  it('accepts a range inside the media', () => {
    expect(checkRange(0, 10, 10)).toBeNull();
    expect(checkRange(2.5, 3, 10)).toBeNull();
  });
  it('needs the start before the end', () => {
    expect(checkRange(3, 3, 10)).toBe('order');
    expect(checkRange(5, 4, 10)).toBe('order');
  });
  it('keeps the range inside the media', () => {
    expect(checkRange(-1, 3, 10)).toBe('bounds');
    expect(checkRange(0, 10.5, 10)).toBe('bounds');
    expect(checkRange(Number.NaN, 3, 10)).toBe('bounds');
  });
});
