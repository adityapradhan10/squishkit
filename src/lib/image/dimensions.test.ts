import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { headerSize } from './dimensions';

const fixture = (p: string) => new Uint8Array(readFileSync(new URL(`../../tools/${p}`, import.meta.url)));
const bytes = (...parts: (string | number[])[]) => new Uint8Array(parts.flatMap((p) => (typeof p === 'string' ? [...p].map((c) => c.charCodeAt(0)) : p)));
const u32be = (n: number) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255];
const le = (n: number, len: number) => Array.from({ length: len }, (_, i) => (n >>> (8 * i)) & 255);

describe('headerSize', () => {
  it('reads real files', () => {
    expect(headerSize(fixture('image-compress/fixtures/gradient.png'), 'image/png')).toEqual({ width: 320, height: 200 });
    expect(headerSize(fixture('image-crop/fixtures/photo.jpg'), 'image/jpeg')).toEqual({ width: 48, height: 32 });
    expect(headerSize(fixture('image-metadata-view/fixtures/camera.webp'), 'image/webp')).toMatchObject({ width: expect.any(Number) as number });
  });
  it('sees a pixel bomb in every format without decoding', () => {
    const png = bytes([0x89], 'PNG', [13, 10, 26, 10], [0, 0, 0, 13], 'IHDR', u32be(50_000), u32be(50_000));
    expect(headerSize(png, 'image/png')).toEqual({ width: 50_000, height: 50_000 });
    const vp8x = bytes('RIFF', [0, 0, 0, 0], 'WEBP', 'VP8X', [10, 0, 0, 0], [0, 0, 0, 0], le(16_383, 3), le(16_383, 3));
    expect(headerSize(vp8x, 'image/webp')).toEqual({ width: 16_384, height: 16_384 });
    const vp8l = bytes('RIFF', [0, 0, 0, 0], 'WEBP', 'VP8L', [0, 0, 0, 0], [0x2f], le((16_383 | (99 << 14)) >>> 0, 4));
    expect(headerSize(vp8l, 'image/webp')).toEqual({ width: 16_384, height: 100 });
    const vp8 = bytes('RIFF', [0, 0, 0, 0], 'WEBP', 'VP8 ', [0, 0, 0, 0], [0, 0, 0], [0x9d, 0x01, 0x2a], le(12_000, 2), le(9_000, 2));
    expect(headerSize(vp8, 'image/webp')).toEqual({ width: 12_000, height: 9_000 });
    const avif = bytes([0, 0, 0, 20], 'ftypavif', [0, 0, 0, 0], [0, 0, 0, 20], 'ispe', [0, 0, 0, 0], u32be(512), u32be(512), [0, 0, 0, 20], 'ispe', [0, 0, 0, 0], u32be(40_000), u32be(30_000));
    expect(headerSize(avif, 'image/avif')).toEqual({ width: 40_000, height: 30_000 });
    expect(headerSize(bytes('GIF89a', le(65_535, 2), le(65_535, 2)), 'image/gif')).toEqual({ width: 65_535, height: 65_535 });
  });
  it('returns null for headers it cannot read', () => {
    expect(headerSize(bytes('nope'), 'image/png')).toBeNull();
    expect(headerSize(fixture('image-compress/fixtures/corrupt.jpg'), 'image/jpeg')).toBeNull();
    expect(headerSize(bytes('RIFF'), 'image/webp')).toBeNull();
    expect(headerSize(bytes('<svg/>'), 'image/svg+xml')).toBeNull();
  });
});
