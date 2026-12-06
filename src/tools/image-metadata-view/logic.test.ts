import { describe, expect, it } from 'vitest';
import exifr from 'exifr';
import { readFileSync } from 'node:fs';
import { dms, fieldCount, findings, flatten, outputName, shutterFraction, summarize, toJson, toVal, webpMetadataAsJpeg } from './logic';

const fixture = (name: string) => new Uint8Array(readFileSync(new URL(`./fixtures/${name}`, import.meta.url)));
const OPTS = { tiff: true, xmp: true, iptc: true, icc: true, jfif: true, ihdr: true, makerNote: false, multiSegment: true, mergeOutput: false } as const;
const read = async (bytes: Uint8Array) => flatten((await exifr.parse(webpMetadataAsJpeg(bytes) ?? bytes, OPTS)) as Record<string, unknown>);

describe('reading real files', () => {
  it('JPEG, PNG and WebP give the same camera, owner and location', async () => {
    for (const name of ['photo.jpg', 'drawing.png', 'camera.webp']) {
      const s = summarize(await read(fixture(name)));
      expect(s.camera, name).toBe('Canon EOS R5');
      expect(s.lens).toBe('RF24-105mm F4 L IS USM');
      expect(s.author).toBe('Jane Example');
      expect(s.serial).toBe('012345678901');
      expect(s.software).toBe('Photo Editor 5.1');
      expect(s.location!.lat).toBeCloseTo(48.8582, 4);
      expect(s.location!.lon).toBeCloseTo(2.2945, 4);
      expect(s.taken?.t).toBe('date');
      expect(findings(s, false)).toEqual(['location', 'serial', 'author', 'device', 'date', 'software']);
    }
  });
  it('orders groups and leaves out the XMP envelope and the error list', async () => {
    const g = await read(fixture('photo.jpg'));
    expect(g.map((x) => x.id)).toEqual(['ifd0', 'exif', 'gps', 'jfif']);
    expect(fieldCount(g)).toBeGreaterThan(15);
  });
  it('a plain PNG has only its header; corrupt or empty input has nothing', async () => {
    const g = await read(fixture('gradient.png'));
    expect(g.map((x) => x.id)).toEqual(['ihdr']);
    expect(summarize(g)).toEqual({ width: 320, height: 200 });
    expect(flatten(undefined)).toEqual([]);
    expect(webpMetadataAsJpeg(new Uint8Array())).toBeNull();
    expect(webpMetadataAsJpeg(fixture('photo.jpg'))).toBeNull();
  });
});

describe('values', () => {
  it('keeps types and cleans text', () => {
    expect(toVal('  Canon\0\0 ')).toEqual({ t: 'text', v: 'Canon' });
    expect(toVal('\0')).toBeNull();
    expect(toVal([1, 2, 3])).toEqual({ t: 'nums', v: [1, 2, 3] });
    expect(toVal(new Uint8Array(40))).toEqual({ t: 'bytes', v: 40 });
    expect(toVal(Array.from({ length: 30 }, () => 1))).toEqual({ t: 'bytes', v: 30 });
    expect(toVal(['Ana', 'Ben'])).toEqual({ t: 'text', v: 'Ana, Ben' });
    expect(toVal(new Date('x'))).toBeNull();
    expect(toVal(Number.NaN)).toBeNull();
    expect(toVal('दिल्ली में ली गई तस्वीर')).toEqual({ t: 'text', v: 'दिल्ली में ली गई तस्वीर' });
  });
  it('flattens nested XMP into dotted keys and exports JSON', () => {
    const g = flatten({ dc: { title: { lang: 'x-default', value: '東京' }, creator: ['A'] }, errors: [{}] });
    expect(g).toEqual([{ id: 'dc', entries: [{ key: 'title.lang', value: { t: 'text', v: 'x-default' } }, { key: 'title.value', value: { t: 'text', v: '東京' } }, { key: 'creator', value: { t: 'text', v: 'A' } }] }]);
    expect(JSON.parse(toJson(g))).toEqual({ dc: { 'title.lang': 'x-default', 'title.value': '東京', creator: 'A' } });
    const d = flatten({ exif: { DateTimeOriginal: new Date(Date.UTC(2024, 0, 2, 3, 4, 5)), MakerNote: new Uint8Array(9) } });
    expect(JSON.parse(toJson(d))).toEqual({ exif: { DateTimeOriginal: '2024-01-02T03:04:05.000Z', MakerNote: '(9 bytes)' } });
  });
  it('altitude below sea level is negative; out-of-range coordinates are ignored', () => {
    const gps = (o: Record<string, unknown>) => summarize(flatten({ gps: o }));
    expect(gps({ latitude: -33.9, longitude: 151.2, GPSAltitude: 12, GPSAltitudeRef: 1 }).location).toEqual({ lat: -33.9, lon: 151.2, alt: -12 });
    expect(gps({ latitude: 200, longitude: 0 }).location).toBeUndefined();
  });
  it('degrees, minutes, seconds', () => {
    expect(dms(48.8582)).toEqual({ d: 48, m: 51, s: 29.52 });
    expect(dms(-2.2945)).toEqual({ d: 2, m: 17, s: 40.2 });
    expect(dms(10.999999999)).toEqual({ d: 11, m: 0, s: 0 });
  });
  it('shutter speeds', () => {
    expect(shutterFraction(0.004)).toBe(250);
    expect(shutterFraction(1 / 3)).toBe(3);
    expect(shutterFraction(2)).toBeNull();
    expect(shutterFraction(0)).toBeNull();
  });
  it('names the export', () => {
    expect(outputName('IMG_1.HEIC')).toBe('IMG_1-metadata.json');
  });
});
