import { describe as group, expect, it } from 'vitest';
import { describe } from './logic';

group('color-picker describe', () => {
  it('gives every notation and the CSS name', () => {
    const d = describe('#663399')!;
    expect(d.values.hex).toBe('#663399');
    expect(d.values.rgb).toBe('rgb(102 51 153)');
    expect(d.name).toBe('rebeccapurple');
    expect(d.nameDistance).toBeLessThan(0.5);
    expect(d.inSrgb).toBe(true);
    expect(d.onWhite).toBeGreaterThan(7);
  });
  it('flags wide-gamut colors and rejects junk', () => {
    expect(describe('color(display-p3 0 1 0)')!.inSrgb).toBe(false);
    expect(describe('hello')).toBeNull();
  });
});
