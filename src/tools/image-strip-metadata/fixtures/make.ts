/**
 * Regenerates the fixtures: `pnpm tsx src/tools/image-strip-metadata/fixtures/make.ts`.
 * Base pictures come from Chromium's own encoders (via Playwright); the metadata is written here,
 * so every value the tests look for is known. The GPS point is the Eiffel Tower.
 */
import { writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { pngChunk } from '../logic';

type Val = { tag: number; type: 2 | 3 | 4 | 5; value: string | number | number[] };

/** Builds a TIFF with IFD0 plus optional EXIF and GPS sub-IFDs. */
export function tiff(le: boolean, ifd0: Val[], exif: Val[], gps: Val[]): Uint8Array {
  const buf = new Uint8Array(4096);
  const dv = new DataView(buf.buffer);
  buf.set(le ? [0x49, 0x49] : [0x4d, 0x4d]);
  dv.setUint16(2, 42, le);
  dv.setUint32(4, 8, le);
  let heap = 1024;
  const writeIfd = (at: number, vals: Val[]) => {
    const sorted = [...vals].sort((a, b) => a.tag - b.tag);
    dv.setUint16(at, sorted.length, le);
    sorted.forEach((v, i) => {
      const e = at + 2 + i * 12;
      dv.setUint16(e, v.tag, le);
      dv.setUint16(e + 2, v.type, le);
      if (v.type === 2) {
        const s = new TextEncoder().encode(`${v.value as string}\0`);
        dv.setUint32(e + 4, s.length, le);
        if (s.length <= 4) buf.set(s, e + 8);
        else {
          buf.set(s, heap);
          dv.setUint32(e + 8, heap, le);
          heap += s.length + (s.length & 1);
        }
      } else if (v.type === 3) {
        dv.setUint32(e + 4, 1, le);
        dv.setUint16(e + 8, v.value as number, le);
      } else if (v.type === 4) {
        dv.setUint32(e + 4, 1, le);
        dv.setUint32(e + 8, v.value as number, le);
      } else {
        const nums = v.value as number[];
        dv.setUint32(e + 4, nums.length, le);
        dv.setUint32(e + 8, heap, le);
        for (const n of nums) {
          dv.setUint32(heap, Math.round(n * 100), le);
          dv.setUint32(heap + 4, 100, le);
          heap += 8;
        }
      }
    });
    dv.setUint32(at + 2 + sorted.length * 12, 0, le);
  };
  writeIfd(8, [...ifd0, { tag: 0x8769, type: 4, value: 300 }, { tag: 0x8825, type: 4, value: 600 }]);
  writeIfd(300, exif);
  writeIfd(600, gps);
  return buf.slice(0, heap);
}

const exifTiff = (le: boolean, orientation: number) =>
  tiff(
    le,
    [
      { tag: 0x010f, type: 2, value: 'Canon' },
      { tag: 0x0110, type: 2, value: 'Canon EOS R5' },
      { tag: 0x0112, type: 3, value: orientation },
      { tag: 0x0131, type: 2, value: 'Photo Editor 5.1' },
      { tag: 0x0132, type: 2, value: '2024:05:01 10:00:00' },
      { tag: 0x013b, type: 2, value: 'Jane Example' },
    ],
    [
      { tag: 0x9003, type: 2, value: '2024:04:30 18:42:07' },
      { tag: 0xa431, type: 2, value: '012345678901' },
      { tag: 0xa434, type: 2, value: 'RF24-105mm F4 L IS USM' },
    ],
    [
      { tag: 1, type: 2, value: 'N' },
      { tag: 2, type: 5, value: [48, 51, 29.52] },
      { tag: 3, type: 2, value: 'E' },
      { tag: 4, type: 5, value: [2, 17, 40.2] },
    ],
  );

const enc = new TextEncoder();
const XMP = enc.encode('<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"/></x:xmpmeta>');
const cat = (...p: Uint8Array[]) => {
  const out = new Uint8Array(p.reduce((n, x) => n + x.length, 0));
  let o = 0;
  for (const x of p) {
    out.set(x, o);
    o += x.length;
  }
  return out;
};
const seg = (marker: number, body: Uint8Array) => cat(new Uint8Array([0xff, marker, (body.length + 2) >> 8, (body.length + 2) & 0xff]), body);
const riff = (type: string, data: Uint8Array) => {
  const head = new Uint8Array(8);
  head.set(enc.encode(type));
  new DataView(head.buffer).setUint32(4, data.length, true);
  return cat(head, data, new Uint8Array(data.length & 1));
};

const browser = await chromium.launch();
const page = await browser.newPage();
const shots = await page.evaluate(async () => {
  const c = new OffscreenCanvas(48, 32);
  const g = c.getContext('2d')!;
  g.fillStyle = '#2563eb';
  g.fillRect(0, 0, 48, 32);
  g.fillStyle = '#facc15';
  g.fillRect(0, 0, 16, 16);
  const out: Record<string, number[]> = {};
  for (const type of ['image/jpeg', 'image/png', 'image/webp']) out[type] = [...new Uint8Array(await (await c.convertToBlob({ type, quality: 0.9 })).arrayBuffer())];
  return out;
});
await browser.close();
const jpeg = new Uint8Array(shots['image/jpeg']!);
const png = new Uint8Array(shots['image/png']!);
const webp = new Uint8Array(shots['image/webp']!);
const dir = new URL('./', import.meta.url).pathname;

// JPEG: SOI, (JFIF if Chromium wrote one), EXIF, XMP, comment, ICC, rest; plus a trailer.
const jfifEnd = jpeg[3] === 0xe0 ? 4 + ((jpeg[4]! << 8) | jpeg[5]!) : 2;
const icc = cat(enc.encode('ICC_PROFILE\0'), new Uint8Array([1, 1]), new Uint8Array(128));
writeFileSync(
  `${dir}photo.jpg`,
  cat(
    jpeg.subarray(0, jfifEnd),
    seg(0xe1, cat(enc.encode('Exif\0\0'), exifTiff(true, 6))),
    seg(0xe1, cat(enc.encode('http://ns.adobe.com/xap/1.0/\0'), XMP)),
    seg(0xfe, enc.encode('Shot on holiday')),
    seg(0xe2, icc),
    jpeg.subarray(jfifEnd),
    enc.encode('TRAILER-DATA'),
  ),
);

// PNG: text chunks, XMP, eXIf (big-endian), tIME, before IDAT.
const ihdrEnd = 8 + 25;
const latin = (s: string) => enc.encode(s);
writeFileSync(
  `${dir}drawing.png`,
  cat(
    png.subarray(0, ihdrEnd),
    pngChunk('tEXt', latin('Software\0Paint 3.0')),
    pngChunk('tEXt', latin('parameters\0a blue square, highly detailed')),
    pngChunk('iTXt', cat(latin('XML:com.adobe.xmp\0\0\0\0\0'), XMP)),
    pngChunk('eXIf', exifTiff(false, 1)),
    pngChunk('tIME', new Uint8Array([0x07, 0xe8, 5, 1, 10, 0, 0])),
    png.subarray(ihdrEnd),
  ),
);

// WebP: Chromium writes VP8X + ICCP + VP8; replace its VP8X and add EXIF + XMP.
const chunks: Uint8Array[] = [];
for (let p = 12; p + 8 <= webp.length; ) {
  const len = new DataView(webp.buffer, webp.byteOffset).getUint32(p + 4, true);
  const end = p + 8 + len + (len & 1);
  if (String.fromCharCode(...webp.subarray(p, p + 4)) !== 'VP8X') chunks.push(webp.subarray(p, end));
  p = end;
}
const image = cat(...chunks);
const vp8x = new Uint8Array(10);
vp8x[0] = 0x08 | 0x04 | (chunks.some((c) => String.fromCharCode(...c.subarray(0, 4)) === 'ICCP') ? 0x20 : 0);
const w = 47, h = 31;
vp8x.set([w & 255, (w >> 8) & 255, w >> 16, h & 255, (h >> 8) & 255, h >> 16], 4);
const body = cat(enc.encode('WEBP'), riff('VP8X', vp8x), image, riff('EXIF', exifTiff(true, 3)), riff('XMP ', XMP));
const head = new Uint8Array(8);
head.set(enc.encode('RIFF'));
new DataView(head.buffer).setUint32(4, body.length, true);
writeFileSync(`${dir}camera.webp`, cat(head, body));
console.log('fixtures written');
