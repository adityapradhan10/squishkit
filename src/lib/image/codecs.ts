/**
 * Image decode / resize / encode for tool workers. Runs inside a Worker only.
 * Codecs (jSquash: MozJPEG, libwebp, libavif, OxiPNG; Apache-2.0) are loaded on demand, so a tool
 * that only writes WebP never downloads the AVIF encoder.
 */
import type { FileKind } from '../tool';
import { overPixelLimit } from './dimensions';
import { formatMime, ImageError, MAX_PIXELS, type OutputFormat } from './formats';

export { formatExt, formatMime, formatOf, ImageError, MAX_PIXELS, type OutputFormat } from './formats';

/**
 * Decodes to RGBA pixels. Uses the browser's decoder first (fast, applies EXIF orientation, converts
 * colour profiles to sRGB), then falls back to WASM decoders for formats the browser can't read.
 */
export async function decode(blob: Blob, kind: FileKind): Promise<ImageData> {
  // Refuse a pixel bomb from its header, before any decoder allocates memory for it.
  if (await overPixelLimit(blob, kind)) throw new ImageError('tooLarge');
  try {
    const bmp = await createImageBitmap(blob, { imageOrientation: 'from-image', colorSpaceConversion: 'default' } as ImageBitmapOptions);
    try {
      if (bmp.width * bmp.height > MAX_PIXELS) throw new ImageError('tooLarge');
      const canvas = new OffscreenCanvas(bmp.width, bmp.height);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new ImageError('decode');
      ctx.drawImage(bmp, 0, 0);
      return ctx.getImageData(0, 0, bmp.width, bmp.height);
    } finally {
      bmp.close();
    }
  } catch (err) {
    if (err instanceof ImageError && err.code === 'tooLarge') throw err;
  }
  const buf = await blob.arrayBuffer();
  try {
    let data: ImageData | null = null;
    if (kind === 'image/avif') data = await (await import('@jsquash/avif/decode.js')).default(buf);
    else if (kind === 'image/webp') data = await (await import('@jsquash/webp/decode.js')).default(buf);
    else if (kind === 'image/jpeg') data = await (await import('@jsquash/jpeg/decode.js')).default(buf);
    else if (kind === 'image/png') data = await (await import('@jsquash/png/decode.js')).default(buf);
    if (data && data.width * data.height > MAX_PIXELS) throw new ImageError('tooLarge');
    if (data) return data;
  } catch (err) {
    if (err instanceof ImageError) throw err;
  }
  throw new ImageError('decode');
}

export interface ResizeTarget {
  width: number;
  height: number;
}

/** High-quality Lanczos3 resampling (in linear light, premultiplied alpha). */
export async function resize(data: ImageData, to: ResizeTarget): Promise<ImageData> {
  if (to.width === data.width && to.height === data.height) return data;
  if (to.width * to.height > MAX_PIXELS) throw new ImageError('tooLarge');
  const { default: resizeImage } = await import('@jsquash/resize');
  return resizeImage(data, { width: to.width, height: to.height, method: 'lanczos3', fitMethod: 'stretch', premultiply: true, linearRGB: true });
}

function hasAlpha(data: ImageData) {
  const d = data.data;
  for (let i = 3; i < d.length; i += 4) if (d[i]! < 255) return true;
  return false;
}

/** JPEG has no transparency: composite onto white so transparent areas don't turn black. */
function flattenOnWhite(data: ImageData): ImageData {
  if (!hasAlpha(data)) return data;
  const out = new Uint8ClampedArray(data.data.length);
  const d = data.data;
  for (let i = 0; i < d.length; i += 4) {
    const a = d[i + 3]! / 255;
    out[i] = Math.round(d[i]! * a + 255 * (1 - a));
    out[i + 1] = Math.round(d[i + 1]! * a + 255 * (1 - a));
    out[i + 2] = Math.round(d[i + 2]! * a + 255 * (1 - a));
    out[i + 3] = 255;
  }
  return new ImageData(out, data.width, data.height);
}

/** quality: 1–100 (ignored for PNG, which is lossless). */
export async function encode(data: ImageData, format: OutputFormat, quality: number): Promise<Blob> {
  const q = Math.min(100, Math.max(1, Math.round(quality)));
  let buf: ArrayBuffer;
  try {
    if (format === 'jpeg') {
      buf = await (await import('@jsquash/jpeg/encode.js')).default(flattenOnWhite(data), { quality: q, progressive: true, optimize_coding: true });
    } else if (format === 'webp') {
      buf = await (await import('@jsquash/webp/encode.js')).default(data, { quality: q, method: 4 });
    } else if (format === 'avif') {
      // libavif quality 0–100; speed 6 is a good size/time balance in a browser.
      buf = await (await import('@jsquash/avif/encode.js')).default(data, { quality: q, speed: 6 });
    } else {
      const png = await (await import('@jsquash/png/encode.js')).default(data);
      buf = await (await import('@jsquash/oxipng/optimise.js')).default(png, { level: 2, interlace: false, optimiseAlpha: true });
    }
  } catch {
    throw new ImageError('encode');
  }
  return new Blob([buf], { type: formatMime[format] });
}

/** Fits (w, h) inside a box, never enlarging. */
export function fitWithin(w: number, h: number, maxW: number, maxH: number): ResizeTarget {
  const s = Math.min(1, maxW / w, maxH / h);
  return { width: Math.max(1, Math.round(w * s)), height: Math.max(1, Math.round(h * s)) };
}
