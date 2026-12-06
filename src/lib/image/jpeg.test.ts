import { describe, expect, it } from 'vitest';
import { jpegOrientation, jpegSize, setJpegOrientation, swapsSides } from './jpeg';

/** SOI + APP1(Exif, one IFD entry for orientation) + SOS. */
function jpeg(orientation: number, littleEndian: boolean): Uint8Array {
  const tiff = littleEndian
    ? [0x49, 0x49, 42, 0, 8, 0, 0, 0, 1, 0, 0x12, 0x01, 3, 0, 1, 0, 0, 0, orientation, 0, 0, 0, 0, 0, 0, 0]
    : [0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, orientation, 0, 0, 0, 0, 0, 0];
  const app1 = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff];
  const len = app1.length + 2;
  return new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xe1, len >> 8, len & 0xff, ...app1, 0xff, 0xda, 0, 2]);
}

describe('jpegOrientation', () => {
  it('reads both byte orders', () => {
    for (let o = 1; o <= 8; o++) {
      expect(jpegOrientation(jpeg(o, true))).toBe(o);
      expect(jpegOrientation(jpeg(o, false))).toBe(o);
    }
  });
  it('falls back to 1 for missing, invalid or truncated data', () => {
    expect(jpegOrientation(new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 2]))).toBe(1);
    expect(jpegOrientation(jpeg(9, true))).toBe(1);
    expect(jpegOrientation(jpeg(6, true).slice(0, 20))).toBe(1);
    expect(jpegOrientation(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe(1);
    expect(jpegOrientation(new Uint8Array())).toBe(1);
  });
  it('knows which orientations swap sides', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8].map(swapsSides)).toEqual([false, false, false, false, true, true, true, true]);
  });
});

describe('setJpegOrientation', () => {
  it('rewrites an existing value in place, in both byte orders', () => {
    for (const le of [true, false]) {
      const src = jpeg(1, le);
      const out = setJpegOrientation(src, 6)!;
      expect(out.length).toBe(src.length);
      expect(jpegOrientation(out)).toBe(6);
      expect(jpegOrientation(src)).toBe(1);
    }
  });
  it('adds an EXIF block after JFIF when there is none', () => {
    const jfif = [0xff, 0xe0, 0, 6, 0x4a, 0x46, 0x49, 0x46];
    const src = new Uint8Array([0xff, 0xd8, ...jfif, 0xff, 0xda, 0, 2, 1, 2, 3]);
    const out = setJpegOrientation(src, 8)!;
    expect(jpegOrientation(out)).toBe(8);
    expect([...out.subarray(2, 10)]).toEqual(jfif);
    expect([...out.subarray(10, 12)]).toEqual([0xff, 0xe1]);
    expect([...out.subarray(out.length - 7)]).toEqual([0xff, 0xda, 0, 2, 1, 2, 3]);
    expect(setJpegOrientation(src, 1)).toEqual(src);
    const bare = new Uint8Array([0xff, 0xd8, 0xff, 0xdb, 0, 2, 0xff, 0xda, 0, 2]);
    expect(jpegOrientation(setJpegOrientation(bare, 3)!)).toBe(3);
  });
  it('refuses what it can’t do safely', () => {
    expect(setJpegOrientation(jpeg(1, true), 9)).toBeNull();
    expect(setJpegOrientation(new Uint8Array([0x89, 0x50, 0x4e, 0x47]), 6)).toBeNull();
    // EXIF whose IFD0 has no orientation entry (one unrelated tag instead).
    const src = jpeg(1, true);
    src[28] = 0x10;
    src[29] = 0x01;
    expect(setJpegOrientation(src, 6)).toBeNull();
  });
});

describe('jpegSize', () => {
  it('reads the frame header', () => {
    const sof = [0xff, 0xc2, 0, 17, 8, 0x01, 0x2c, 0x07, 0x80, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1];
    expect(jpegSize(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc4, 0, 2, ...sof, 0xff, 0xda, 0, 2]))).toEqual({
      width: 1920,
      height: 300,
    });
    expect(jpegSize(new Uint8Array([0xff, 0xd8, 0xff, 0xda, 0, 2]))).toBeNull();
    expect(jpegSize(new Uint8Array([1, 2, 3]))).toBeNull();
  });
});
