import { describe, expect, it } from 'vitest';
import { clampRect, drag, largest, nudge, outputName, ratioOf, reshape, scaleRect, targetFormat, withField, type Rect } from './logic';

const W = 400;
const H = 300;
const inside = (r: Rect) =>
  r.x >= 0 && r.y >= 0 && r.w >= 1 && r.h >= 1 && r.x + r.w <= W && r.y + r.h <= H && [r.x, r.y, r.w, r.h].every(Number.isInteger);

describe('ratios and starting crops', () => {
  it('reads ratios', () => {
    expect(ratioOf('free', W, H)).toBeNull();
    expect(ratioOf('original', W, H)).toBeCloseTo(4 / 3);
    expect(ratioOf('16:9', W, H)).toBeCloseTo(16 / 9);
    expect(ratioOf('9:16', W, H)).toBeCloseTo(9 / 16);
  });
  it('largest centred crop', () => {
    expect(largest(null, W, H)).toEqual({ x: 0, y: 0, w: 400, h: 300 });
    expect(largest(1, W, H)).toEqual({ x: 50, y: 0, w: 300, h: 300 });
    expect(largest(16 / 9, W, H)).toEqual({ x: 0, y: 38, w: 400, h: 225 });
  });
  it('reshape keeps the centre and fits', () => {
    const r = reshape({ x: 100, y: 100, w: 100, h: 100 }, 4, W, H);
    expect(r.w / r.h).toBeCloseTo(4, 1);
    expect(r.x + r.w / 2).toBeCloseTo(150, 0);
    expect(inside(reshape({ x: 0, y: 0, w: 400, h: 300 }, 9 / 16, W, H))).toBe(true);
    expect(reshape({ x: 0, y: 0, w: 400, h: 300 }, 9 / 16, W, H).h).toBe(300);
  });
  it('clamps', () => {
    expect(clampRect({ x: 390, y: 295, w: 50, h: 50 }, W, H)).toEqual({ x: 350, y: 250, w: 50, h: 50 });
    expect(clampRect({ x: -5, y: 290, w: 1000, h: 0.2 }, W, H)).toEqual({ x: 0, y: 290, w: 400, h: 1 });
  });
});

describe('drag', () => {
  const start = { x: 100, y: 100, w: 100, h: 100 };
  it('moves inside the image', () => {
    expect(drag(start, 'move', 30, -20, null, W, H)).toEqual({ x: 130, y: 80, w: 100, h: 100 });
    expect(drag(start, 'move', 1000, 1000, null, W, H)).toEqual({ x: 300, y: 200, w: 100, h: 100 });
  });
  it('resizes freely from any handle, never inverting', () => {
    expect(drag(start, 'se', 50, 20, null, W, H)).toEqual({ x: 100, y: 100, w: 150, h: 120 });
    expect(drag(start, 'nw', -50, -150, null, W, H)).toEqual({ x: 50, y: 0, w: 150, h: 200 });
    expect(drag(start, 'w', 500, 0, null, W, H)).toEqual({ x: 199, y: 100, w: 1, h: 100 });
    expect(drag(start, 'e', 1000, 0, null, W, H)).toEqual({ x: 100, y: 100, w: 300, h: 100 });
  });
  it('keeps the ratio on corners, anchored at the opposite corner, and stays inside', () => {
    const r = drag(start, 'se', 100, 10, 2, W, H);
    expect([r.x, r.y]).toEqual([100, 100]);
    expect(r.w / r.h).toBeCloseTo(2, 1);
    const big = drag(start, 'se', 1000, 1000, 1, W, H);
    expect(big).toEqual({ x: 100, y: 100, w: 200, h: 200 });
    const nw = drag(start, 'nw', -500, -10, 1, W, H);
    expect(nw.x + nw.w).toBe(200);
    expect(nw.y + nw.h).toBe(200);
    expect(nw.w).toBe(nw.h);
    expect(inside(nw)).toBe(true);
  });
  it('keeps the ratio on edges, centred on the other axis', () => {
    const r = drag(start, 'e', 100, 0, 1, W, H);
    expect(r).toEqual({ x: 100, y: 50, w: 200, h: 200 });
    const tall = drag({ x: 150, y: 10, w: 100, h: 100 }, 's', 0, 500, 1, W, H);
    expect(tall.h).toBe(tall.w);
    expect(inside(tall)).toBe(true);
  });
  it('random drags always stay inside the image and keep the ratio', () => {
    const handles = ['move', 'n', 's', 'e', 'w', 'ne', 'nw', 'se', 'sw'] as const;
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
    for (let i = 0; i < 2000; i++) {
      const ratio = i % 3 === 0 ? null : i % 3 === 1 ? 1 : 16 / 9;
      const s = ratio
        ? reshape(clampRect({ x: 200 + rnd() * 150, y: 150 + rnd() * 100, w: 50, h: 50 }, W, H), ratio, W, H)
        : clampRect({ x: 150, y: 100, w: 80, h: 60 }, W, H);
      const r = drag(s, handles[i % handles.length]!, rnd() * 500, rnd() * 500, ratio, W, H);
      expect(inside(r)).toBe(true);
      if (ratio && r.w > 20 && r.h > 20) expect(Math.abs(r.w / r.h - ratio) / ratio).toBeLessThan(0.06);
    }
  });
});

describe('keyboard and fields', () => {
  it('nudges by about 1% of the image', () => {
    const r = { x: 100, y: 100, w: 50, h: 50 };
    expect(nudge(r, 'ArrowRight', false, null, W, H)).toEqual({ x: 104, y: 100, w: 50, h: 50 });
    expect(nudge(r, 'ArrowDown', true, null, W, H)).toEqual({ x: 100, y: 100, w: 50, h: 54 });
    expect(nudge(r, 'a', false, null, W, H)).toBeNull();
  });
  it('typed numbers follow the ratio and stay inside', () => {
    const r = { x: 300, y: 0, w: 100, h: 100 };
    expect(withField(r, 'w', 200, 1, W, H)).toEqual({ x: 200, y: 0, w: 200, h: 200 });
    expect(withField(r, 'h', 10_000, 2, W, H)).toEqual({ x: 0, y: 0, w: 400, h: 200 });
    expect(withField(r, 'x', -20, null, W, H)).toEqual({ x: 0, y: 0, w: 100, h: 100 });
    expect(withField(r, 'w', Number.NaN, null, W, H)).toBe(r);
  });
});

describe('output', () => {
  it('uses PNG for shapes when JPEG was asked for', () => {
    expect(targetFormat('image/jpeg', 'same', 'rect')).toBe('jpeg');
    expect(targetFormat('image/jpeg', 'same', 'circle')).toBe('png');
    expect(targetFormat('image/jpeg', 'webp', 'rounded')).toBe('webp');
    expect(targetFormat('image/gif', 'same', 'rect')).toBe('png');
  });
  it('names files', () => {
    expect(outputName('photo.jpeg', 'jpeg')).toBe('photo-cropped.jpg');
    expect(outputName('.png', 'png')).toBe('.png-cropped.png');
    expect(outputName('', 'png')).toBe('image-cropped.png');
  });
  it('scales a crop to a differently sized decode', () => {
    expect(scaleRect({ x: 10, y: 20, w: 30, h: 40 }, 100, 100, 200, 50)).toEqual({ x: 20, y: 10, w: 60, h: 20 });
  });
});
