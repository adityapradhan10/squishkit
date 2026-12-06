import { describe, expect, it } from 'vitest';
import { closestName, contrast, hex, isDisplayable, notations, parseColor } from './color';

describe('color', () => {
  it('parses any CSS color, and bare hex', () => {
    expect(hex(parseColor('rebeccapurple')!)).toBe('#663399');
    expect(hex(parseColor('ff8800')!)).toBe('#ff8800');
    expect(hex(parseColor('rgb(255 0 0 / 50%)')!)).toBe('#ff000080');
    expect(hex(parseColor('oklch(62.8% 0.2577 29.23)')!)).toBe('#ff0000');
    expect(parseColor('not a color')).toBeNull();
    expect(parseColor('')).toBeNull();
  });
  it('prints every notation', () => {
    const n = notations(parseColor('#336699')!);
    expect(n.rgb).toBe('rgb(51 102 153)');
    expect(n.hsl).toBe('hsl(210 50% 40%)');
    expect(n.oklch).toMatch(/^oklch\(4\d\.\d+% 0\.\d+ 2\d\d\.?\d*\)$/);
    expect(notations(parseColor('#808080')!).hsl).toBe('hsl(0 0% 50.2%)');
  });
  it('maps out-of-gamut colors into sRGB by lowering chroma', () => {
    const vivid = parseColor('oklch(70% 0.4 150)')!;
    expect(isDisplayable(vivid)).toBe(false);
    expect(hex(vivid)).toMatch(/^#[0-9a-f]{6}$/);
  });
  it('names and contrast', () => {
    expect(closestName(parseColor('#ff0001')!).name).toBe('red');
    expect(contrast(parseColor('#000')!, parseColor('#fff')!)).toBeCloseTo(21, 5);
    expect(contrast(parseColor('#777')!, parseColor('#fff')!)).toBeCloseTo(4.48, 2);
    // 50% black over white is mid grey.
    expect(contrast(parseColor('rgb(0 0 0 / 0.5)')!, parseColor('#fff')!)).toBeCloseTo(3.98, 1);
  });
});
