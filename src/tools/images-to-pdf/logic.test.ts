import { describe, expect, it } from 'vitest';
import { orientationMatrix, outputName, place } from './logic';

const apply = (m: number[], u: number, v: number) => [m[0]! * u + m[2]! * v + m[4]!, m[1]! * u + m[3]! * v + m[5]!].map((n) => Math.round(n * 1000) / 1000 + 0);

describe('place', () => {
  it('fits and centers on A4, turning the page for wide images in auto mode', () => {
    const tall = place(1000, 2000, { size: 'a4', orientation: 'auto', margin: 'none' });
    expect(tall.pageWidth).toBe(595.28);
    expect(tall.height).toBeCloseTo(841.89);
    expect(tall.x).toBeCloseTo((595.28 - 420.945) / 2);
    const wide = place(4000, 3000, { size: 'a4', orientation: 'auto', margin: 'small' });
    expect(wide.pageWidth).toBe(841.89);
    expect(wide.pageHeight).toBe(595.28);
    expect(wide.height).toBeCloseTo(595.28 - 36);
    expect(wide.y).toBeCloseTo(18);
  });
  it('honours a fixed orientation', () => {
    const p = place(4000, 3000, { size: 'letter', orientation: 'portrait', margin: 'large' });
    expect([p.pageWidth, p.pageHeight]).toEqual([612, 792]);
    expect(p.width).toBeCloseTo(612 - 72);
  });
  it('"image" pages wrap the image at 96 px per inch plus the margin', () => {
    expect(place(960, 480, { size: 'image', orientation: 'auto', margin: 'small' })).toEqual({ pageWidth: 756, pageHeight: 396, x: 18, y: 18, width: 720, height: 360 });
  });
  it('tiny and huge images still fit', () => {
    const p = place(1, 1, { size: 'a5', orientation: 'auto', margin: 'none' });
    expect(p.width).toBeCloseTo(419.53);
    const q = place(60000, 10, { size: 'a4', orientation: 'auto', margin: 'none' });
    expect(q.width).toBeCloseTo(841.89);
  });
});

describe('orientationMatrix', () => {
  const box = { x: 10, y: 20, width: 100, height: 50 };
  // Where the stored image's top-left corner (u=0, v=1) ends up for each orientation.
  const topLeft: Record<number, number[]> = {
    1: [10, 70], // top-left
    2: [110, 70], // mirrored: top-right
    3: [110, 20], // 180°: bottom-right
    4: [10, 20], // flipped: bottom-left
    5: [10, 70], // transposed: stays top-left
    6: [110, 70], // 90° clockwise: top-right
    7: [110, 20], // transverse: bottom-right
    8: [10, 20], // 90° counter-clockwise: bottom-left
  };
  it('maps the stored top-left corner where EXIF says it belongs, and fills the box', () => {
    for (let o = 1; o <= 8; o++) {
      const m = orientationMatrix(o, box);
      expect(apply(m, 0, 1)).toEqual(topLeft[o]);
      const corners = [apply(m, 0, 0), apply(m, 1, 0), apply(m, 0, 1), apply(m, 1, 1)].map((p) => p.join(',')).sort();
      expect(corners).toEqual(['10,20', '10,70', '110,20', '110,70']);
    }
  });
  it('stored top-right goes to the bottom-right for 6 (rotate clockwise)', () => {
    expect(apply(orientationMatrix(6, box), 1, 1)).toEqual([110, 20]);
    expect(apply(orientationMatrix(8, box), 1, 1)).toEqual([10, 70]);
  });
  it('unknown values act like 1', () => {
    expect(orientationMatrix(0, box)).toEqual(orientationMatrix(1, box));
  });
});

describe('outputName', () => {
  it('names the file', () => {
    expect(outputName(['IMG_001.jpeg'])).toBe('IMG_001.pdf');
    expect(outputName(['a.png', 'b.png'])).toBe('images.pdf');
    expect(outputName(['.png'])).toBe('image.pdf');
  });
});
