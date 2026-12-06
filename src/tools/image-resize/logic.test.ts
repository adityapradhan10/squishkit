import { describe, expect, it } from 'vitest';
import { DEFAULTS, outputName, targetFormat, targetSize } from './logic';

describe('targetSize', () => {
  it('scales by percent', () => {
    expect(targetSize(4000, 3000, { ...DEFAULTS, mode: 'percent', percent: 25 })).toEqual({ width: 1000, height: 750 });
    expect(targetSize(10, 10, { ...DEFAULTS, mode: 'percent', percent: 200 })).toEqual({ width: 20, height: 20 });
  });
  it('fits inside a box without enlarging', () => {
    expect(targetSize(4000, 3000, { ...DEFAULTS, mode: 'fit', width: 1920, height: 1080 })).toEqual({ width: 1440, height: 1080 });
    expect(targetSize(800, 600, { ...DEFAULTS, mode: 'fit', width: 1920, height: 1080 })).toEqual({ width: 800, height: 600 });
  });
  it('sets an exact size, with or without keeping the ratio', () => {
    expect(targetSize(4000, 3000, { ...DEFAULTS, mode: 'exact', width: 1000, keepRatio: true })).toEqual({ width: 1000, height: 750 });
    expect(targetSize(4000, 3000, { ...DEFAULTS, mode: 'exact', width: 500, height: 500, keepRatio: false })).toEqual({ width: 500, height: 500 });
  });
  it('never returns zero or absurd sizes', () => {
    expect(targetSize(5000, 1, { ...DEFAULTS, mode: 'percent', percent: 1 })).toEqual({ width: 50, height: 1 });
    expect(targetSize(100, 100, { ...DEFAULTS, mode: 'exact', width: 1e9, keepRatio: false, height: 0 })).toEqual({ width: 30000, height: 1 });
  });
});

describe('formats and names', () => {
  it('turns GIF and BMP into PNG when keeping the format', () => {
    expect(targetFormat('image/gif', 'same')).toBe('png');
    expect(targetFormat('image/bmp', 'same')).toBe('png');
    expect(targetFormat('image/webp', 'same')).toBe('webp');
  });
  it('adds the size to the name', () => {
    expect(outputName('cat.jpeg', 'webp', { width: 640, height: 480 })).toBe('cat-640x480.webp');
  });
});
