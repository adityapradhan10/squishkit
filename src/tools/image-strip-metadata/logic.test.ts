import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { crc32, strip, StripError, type StripOptions } from './logic';

const load = (name: string) => new Uint8Array(readFileSync(new URL(`./fixtures/${name}`, import.meta.url)));
const has = (b: Uint8Array, s: string) => Buffer.from(b).includes(s);
const all: StripOptions = { keepIcc: false, keepOrientation: false };

describe('JPEG', () => {
  const jpg = load('photo.jpg');

  it('reports what it found', () => {
    const { report } = strip(jpg, 'image/jpeg');
    expect(report.camera).toBe('Canon EOS R5');
    expect(report.lens).toBe('RF24-105mm F4 L IS USM');
    expect(report.taken).toBe('2024:04:30 18:42:07');
    expect(report.software).toBe('Photo Editor 5.1');
    expect(report.author).toBe('Jane Example');
    expect(report.serial).toBe('012345678901');
    expect(report.orientation).toBe(6);
    expect(report.gps!.lat).toBeCloseTo(48.8582, 3);
    expect(report.gps!.lon).toBeCloseTo(2.2945, 3);
    expect(report.found).toEqual(expect.arrayContaining(['exif', 'xmp', 'comment', 'icc', 'trailer']));
  });

  it('removes everything but the picture', () => {
    const { bytes } = strip(jpg, 'image/jpeg', all);
    for (const s of ['Canon', 'Jane', 'xmpmeta', 'holiday', 'ICC_PROFILE', 'TRAILER', 'Exif']) expect(has(bytes, s), s).toBe(false);
    expect(bytes.at(-2)).toBe(0xff);
    expect(bytes.at(-1)).toBe(0xd9);
    // Stripping again finds nothing.
    expect(strip(bytes, 'image/jpeg', all).report.found).toEqual([]);
  });

  it('keeps ICC and orientation when asked', () => {
    const { bytes } = strip(jpg, 'image/jpeg');
    expect(has(bytes, 'ICC_PROFILE')).toBe(true);
    expect(has(bytes, 'Canon')).toBe(false);
    const again = strip(bytes, 'image/jpeg', all).report;
    expect(again.orientation).toBe(6);
    expect(again.camera).toBeUndefined();
  });

  it('drops a thumbnail hidden in the JFIF header', () => {
    // SOI, JFIF APP0 with a 2×1 RGB thumbnail (6 bytes), then the photo's own segments.
    const thumb = [0xaa, 0xbb, 0xcc, 0xdd, 0xee, 0xff];
    const app0 = [0xff, 0xe0, 0, 16 + thumb.length, ...Buffer.from('JFIF\0'), 1, 2, 0, 0, 1, 0, 1, 2, 1, ...thumb];
    const withThumb = new Uint8Array([0xff, 0xd8, ...app0, ...jpg.subarray(2)]);
    const { bytes, report } = strip(withThumb, 'image/jpeg', all);
    expect(report.found).toContain('other');
    expect(Buffer.from(bytes).includes(Buffer.from(thumb))).toBe(false);
    // The JFIF header stays, now 16 bytes long and saying "no thumbnail".
    expect([...bytes.subarray(2, 6)]).toEqual([0xff, 0xe0, 0, 16]);
    expect([...bytes.subarray(18, 20)]).toEqual([0, 0]);
  });

  it('rejects broken files', () => {
    expect(() => strip(jpg.subarray(0, 600), 'image/jpeg')).toThrow(StripError);
    expect(() => strip(new Uint8Array([0xff, 0xd8, 0xff]), 'image/jpeg')).toThrow(StripError);
    expect(() => strip(new Uint8Array(0), 'image/jpeg')).toThrow(StripError);
  });
});

describe('PNG', () => {
  const png = load('drawing.png');

  it('reports text keys, EXIF and time', () => {
    const { report } = strip(png, 'image/png');
    expect(report.textKeys).toEqual(['Software', 'parameters']);
    expect(report.found).toEqual(expect.arrayContaining(['text', 'xmp', 'exif', 'time']));
    expect(report.gps).toBeDefined();
    expect(report.camera).toBe('Canon EOS R5');
  });

  it('drops them and keeps valid chunks', () => {
    const { bytes } = strip(png, 'image/png', all);
    for (const s of ['tEXt', 'iTXt', 'eXIf', 'tIME', 'highly detailed']) expect(has(bytes, s), s).toBe(false);
    expect(has(bytes, 'IDAT')).toBe(true);
    expect(has(bytes, 'IEND')).toBe(true);
    expect(strip(bytes, 'image/png', all).report.found).toEqual([]);
  });

  it('computes PNG CRCs', () => {
    expect(crc32(new TextEncoder().encode('IEND'))).toBe(0xae426082);
  });

  it('rejects a PNG without IEND', () => {
    expect(() => strip(png.subarray(0, png.length - 12), 'image/png')).toThrow(StripError);
  });
});

describe('WebP', () => {
  const webp = load('camera.webp');

  it('drops EXIF and XMP and fixes the header', () => {
    const before = strip(webp, 'image/webp');
    expect(before.report.found).toEqual(expect.arrayContaining(['exif', 'xmp']));
    expect(before.report.orientation).toBe(3);

    const { bytes } = strip(webp, 'image/webp', all);
    expect(has(bytes, 'XMP ')).toBe(false);
    expect(has(bytes, 'EXIF')).toBe(false);
    const dv = new DataView(bytes.buffer, bytes.byteOffset);
    expect(dv.getUint32(4, true)).toBe(bytes.length - 8);
    expect(bytes[20]! & 0x0c).toBe(0); // VP8X flags: no EXIF, no XMP
  });

  it('writes orientation back with the EXIF flag set', () => {
    const { bytes } = strip(webp, 'image/webp');
    expect(bytes[20]! & 0x08).toBe(0x08);
    expect(strip(bytes, 'image/webp', all).report).toMatchObject({ orientation: 3, found: ['icc', 'exif'] });
  });

  it('rejects files with no image data', () => {
    expect(() => strip(webp.subarray(0, 30), 'image/webp')).toThrow(StripError);
  });
});

it('refuses other formats', () => {
  expect(() => strip(new Uint8Array(10), 'image/gif')).toThrow(StripError);
});
