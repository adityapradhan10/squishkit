/**
 * Builds the PDF with pdf-lib (MIT). JPEG bytes are embedded as they are (no re-encoding, no
 * quality loss); PNG is embedded losslessly. `buildPdf` is DOM-free (it runs in tests);
 * `prepareImage` needs a worker (it decodes other formats with createImageBitmap).
 */
import { concatTransformationMatrix, drawObject, PDFDocument, popGraphicsState, pushGraphicsState } from '@cantoo/pdf-lib';
import { overPixelLimit } from '../image/dimensions';
import { jpegOrientation, swapsSides } from '../image/jpeg';
import type { FileKind } from '../tool';
import { orientationMatrix, place, type Options } from './layout';

export interface PreparedImage {
  readonly bytes: Uint8Array;
  readonly format: 'jpeg' | 'png';
  /** EXIF orientation 1–8 (JPEG only; others are already upright). */
  readonly orientation: number;
}

export class ImageToPdfError extends Error {
  constructor(
    readonly code: 'decode' | 'tooLarge',
    readonly index: number,
  ) {
    super(`${code}:${index}`);
    this.name = 'ImageToPdfError';
  }

  /** Sent across the worker boundary with the code. */
  get detail() {
    return { index: this.index };
  }
}

export async function buildPdf(images: readonly PreparedImage[], options: Options, progress: (f: number) => void = () => {}): Promise<Uint8Array> {
  const doc = await PDFDocument.create({ updateMetadata: false });
  for (const [i, img] of images.entries()) {
    let embedded;
    try {
      embedded = img.format === 'jpeg' ? await doc.embedJpg(img.bytes) : await doc.embedPng(img.bytes);
    } catch {
      throw new ImageToPdfError('decode', i);
    }
    const swap = img.format === 'jpeg' && swapsSides(img.orientation);
    const w = swap ? embedded.height : embedded.width;
    const h = swap ? embedded.width : embedded.height;
    const p = place(w, h, options);
    const page = doc.addPage([p.pageWidth, p.pageHeight]);
    const name = page.node.newXObject('Image', embedded.ref);
    const [a, b, c, d, e, f] = orientationMatrix(img.format === 'jpeg' ? img.orientation : 1, p);
    page.pushOperators(pushGraphicsState(), concatTransformationMatrix(a, b, c, d, e, f), drawObject(name), popGraphicsState());
    progress((i + 1) / (images.length + 1));
  }
  const out = await doc.save({ useObjectStreams: true });
  progress(1);
  return out;
}

/**
 * JPEG and PNG go in as they are. WebP, AVIF, GIF (first frame) and BMP are decoded by the browser
 * and re-encoded: PNG when they have transparency, otherwise JPEG at quality 92.
 */
export async function prepareImage(file: Blob, kind: FileKind, index: number): Promise<PreparedImage> {
  // pdf-lib inflates PNGs and the browser decodes the rest: refuse a pixel bomb from its header.
  if (await overPixelLimit(file, kind)) throw new ImageToPdfError('tooLarge', index);
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (kind === 'image/jpeg') return { bytes, format: 'jpeg', orientation: jpegOrientation(bytes) };
  if (kind === 'image/png') return { bytes, format: 'png', orientation: 1 };
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new ImageToPdfError('decode', index);
  }
  const canvas = new OffscreenCanvas(bmp.width, bmp.height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new ImageToPdfError('decode', index);
  ctx.drawImage(bmp, 0, 0);
  bmp.close();
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  let alpha = false;
  for (let i = 3; i < data.length; i += 4)
    if (data[i]! < 255) {
      alpha = true;
      break;
    }
  const blob = await canvas.convertToBlob(alpha ? { type: 'image/png' } : { type: 'image/jpeg', quality: 0.92 });
  return { bytes: new Uint8Array(await blob.arrayBuffer()), format: alpha ? 'png' : 'jpeg', orientation: 1 };
}
