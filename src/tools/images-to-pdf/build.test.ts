import { readFileSync } from 'node:fs';
import { PDFDocument } from '@cantoo/pdf-lib';
import { describe, expect, it } from 'vitest';
import { jpegOrientation } from '../../lib/image/jpeg';
import { buildPdf, ImageToPdfError } from '../../lib/pdf/images';

const fixture = (name: string) => new Uint8Array(readFileSync(new URL(`./fixtures/${name}`, import.meta.url)));
const contains = (hay: Uint8Array, needle: Uint8Array) => Buffer.from(hay).includes(Buffer.from(needle));

describe('buildPdf', () => {
  it('one page per image, JPEG bytes embedded untouched, sideways photos turned upright', async () => {
    const photo = fixture('photo.jpg'); // 48 × 32 stored, EXIF orientation 6
    const png = fixture('alpha.png'); // 64 × 48
    expect(jpegOrientation(photo)).toBe(6);
    const pdf = await buildPdf(
      [
        { bytes: photo, format: 'jpeg', orientation: 6 },
        { bytes: png, format: 'png', orientation: 1 },
      ],
      { size: 'image', orientation: 'auto', margin: 'none' },
    );
    // The JPEG scan data (after the headers) appears byte for byte.
    expect(contains(pdf, photo.slice(photo.length - 200))).toBe(true);
    const doc = await PDFDocument.load(pdf);
    expect(doc.getPageCount()).toBe(2);
    expect(doc.getPage(0).getSize()).toEqual({ width: 24, height: 36 }); // 32 × 48 px shown upright
    expect(doc.getPage(1).getSize()).toEqual({ width: 48, height: 36 });
  });
  it('A4 pages turn to match the image in auto mode', async () => {
    const pdf = await buildPdf([{ bytes: fixture('alpha.png'), format: 'png', orientation: 1 }], { size: 'a4', orientation: 'auto', margin: 'small' });
    const doc = await PDFDocument.load(pdf);
    expect(doc.getPage(0).getSize()).toEqual({ width: 841.89, height: 595.28 });
  });
  it('a damaged image names its position', async () => {
    const good = { bytes: fixture('photo.jpg'), format: 'jpeg' as const, orientation: 1 };
    await expect(buildPdf([good, { bytes: fixture('corrupt.jpg'), format: 'jpeg', orientation: 1 }], { size: 'a4', orientation: 'auto', margin: 'none' })).rejects.toEqual(new ImageToPdfError('decode', 1));
    await expect(buildPdf([{ bytes: new Uint8Array([1, 2, 3]), format: 'png', orientation: 1 }], { size: 'a4', orientation: 'auto', margin: 'none' })).rejects.toBeInstanceOf(ImageToPdfError);
  });
});
