import { describe, expect, it } from 'vitest';
import {
  canBeLossless,
  clampAngle,
  compose,
  DEFAULTS,
  flipH,
  flipV,
  matrixOf,
  outputName,
  rotateLeft,
  rotateRight,
  straighten,
  turnedSize,
  type Turn,
} from './logic';

const all: Turn[] = [1, 2, 3, 4, 5, 6, 7, 8];
/** Where the stored pixel (x, y) of a w×h image lands after the turn, in the turned image. */
function place(t: Turn, w: number, h: number, x: number, y: number) {
  const [a, b, c, d] = matrixOf(t);
  const px = a * (x - (w - 1) / 2) + c * (y - (h - 1) / 2);
  const py = b * (x - (w - 1) / 2) + d * (y - (h - 1) / 2);
  const s = turnedSize(w, h, t);
  return [px + (s.width - 1) / 2, py + (s.height - 1) / 2];
}

describe('turns', () => {
  it('match the EXIF meaning of each orientation', () => {
    // Top-left pixel of a 4×2 image: where it ends up when shown.
    expect(place(1, 4, 2, 0, 0)).toEqual([0, 0]);
    expect(place(2, 4, 2, 0, 0)).toEqual([3, 0]); // mirrored
    expect(place(3, 4, 2, 0, 0)).toEqual([3, 1]); // 180°
    expect(place(4, 4, 2, 0, 0)).toEqual([0, 1]); // flipped
    expect(place(5, 4, 2, 0, 0)).toEqual([0, 0]); // transposed
    expect(place(6, 4, 2, 0, 0)).toEqual([1, 0]); // clockwise: top-left goes to top-right of a 2×4
    expect(place(7, 4, 2, 0, 0)).toEqual([1, 3]);
    expect(place(8, 4, 2, 0, 0)).toEqual([0, 3]); // counter-clockwise: to bottom-left
  });
  it('form a group: four right turns are nothing, left undoes right, flips undo themselves', () => {
    for (const t of all) {
      expect(rotateRight(rotateRight(rotateRight(rotateRight(t))))).toBe(t);
      expect(rotateLeft(rotateRight(t))).toBe(t);
      expect(flipH(flipH(t))).toBe(t);
      expect(flipV(flipV(t))).toBe(t);
      expect(compose(1, t)).toBe(t);
      expect(compose(t, 1)).toBe(t);
    }
    expect(rotateRight(1)).toBe(6);
    expect(rotateLeft(1)).toBe(8);
    expect(rotateRight(rotateRight(1))).toBe(3);
    expect(flipV(flipH(1))).toBe(3);
    // Mirror, then turn right = EXIF 7 ("mirror horizontal and rotate 90° clockwise").
    expect(rotateRight(flipH(1))).toBe(7);
    expect(rotateLeft(flipH(1))).toBe(5);
  });
  it('compose a phone photo’s own orientation with a turn', () => {
    // A photo stored sideways (6) that the user turns right once more ends up upside down (3).
    expect(compose(6, 6)).toBe(3);
    expect(compose(8, 6)).toBe(1);
  });
});

describe('straighten', () => {
  it('keeps the size at 0°', () => {
    expect(straighten(400, 300, 0, 'crop')).toEqual({ width: 400, height: 300 });
  });
  it('crops the largest rectangle of the same shape with no empty corners', () => {
    const r = straighten(400, 300, 10, 'crop');
    expect(r.width / r.height).toBeCloseTo(4 / 3, 1);
    // Its corners, turned back into the image, stay inside it.
    const t = (10 * Math.PI) / 180;
    for (const [x, y] of [
      [r.width / 2, r.height / 2],
      [r.width / 2, -r.height / 2],
    ] as const) {
      expect(Math.abs(x * Math.cos(t) + y * Math.sin(t))).toBeLessThanOrEqual(200 + 1e-9);
      expect(Math.abs(-x * Math.sin(t) + y * Math.cos(t))).toBeLessThanOrEqual(150 + 1e-9);
    }
    expect(straighten(400, 300, -10, 'crop')).toEqual(r);
  });
  it('expands to hold the whole image', () => {
    expect(straighten(400, 300, 45, 'expand')).toEqual({ width: 495, height: 495 });
    expect(straighten(1, 1, 45, 'crop')).toEqual({ width: 1, height: 1 });
  });
  it('clamps angles', () => {
    expect(clampAngle(60)).toBe(45);
    expect(clampAngle(-1.234)).toBe(-1.2);
    expect(clampAngle(Number.NaN)).toBe(0);
  });
});

describe('lossless and output', () => {
  it('is lossless only for a JPEG kept as JPEG with no straightening', () => {
    const o = { ...DEFAULTS, turn: 6 as Turn };
    expect(canBeLossless('image/jpeg', o)).toBe(true);
    expect(canBeLossless('image/jpeg', { ...o, format: 'jpeg' })).toBe(true);
    expect(canBeLossless('image/jpeg', { ...o, angle: 1 })).toBe(false);
    expect(canBeLossless('image/jpeg', { ...o, format: 'webp' })).toBe(false);
    expect(canBeLossless('image/jpeg', { ...o, lossless: false })).toBe(false);
    expect(canBeLossless('image/png', o)).toBe(false);
  });
  it('names files', () => {
    expect(outputName('IMG_1.JPG', 'jpeg')).toBe('IMG_1-rotated.jpg');
    expect(outputName('scan.gif', 'png')).toBe('scan-rotated.png');
  });
});
