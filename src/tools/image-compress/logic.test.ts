import { describe, expect, it } from 'vitest';
import { outputName, pickSmaller, targetFormat } from './logic';

describe('image-compress logic', () => {
  it('keeps the input format by default', () => {
    expect(targetFormat('image/png', 'same')).toBe('png');
    expect(targetFormat('image/jpeg', 'same')).toBe('jpeg');
    expect(targetFormat('image/jpeg', 'avif')).toBe('avif');
  });
  it('renames the extension', () => {
    expect(outputName('holiday.beach.JPG', 'webp')).toBe('holiday.beach.webp');
    expect(outputName('noext', 'jpeg')).toBe('noext.jpg');
    expect(outputName('.hidden', 'png')).toBe('.hidden.png');
  });
  it('never returns a bigger file in the same format', () => {
    expect(pickSmaller(1000, 1200, true)).toBe('original');
    expect(pickSmaller(1000, 800, true)).toBe('encoded');
    expect(pickSmaller(1000, 1200, false)).toBe('encoded');
  });
});
