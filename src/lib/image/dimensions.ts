/**
 * Width and height read from an image's header, without decoding any pixels. Used to refuse a
 * "pixel bomb" (a small file that expands to gigabytes) before the decoder allocates for it.
 * DOM-free. Returns null when the header can't be read; callers then rely on later checks.
 */
import type { FileKind } from '../tool';
import { MAX_PIXELS } from './formats';
import { jpegSize } from './jpeg';

export interface Size {
  width: number;
  height: number;
}

/** Enough of the file for every header below in practice (JPEG metadata comes before the frame). */
export const HEADER_BYTES = 256 * 1024;

const ascii = (b: Uint8Array, at: number, s: string) => {
  for (let i = 0; i < s.length; i++) if (b[at + i] !== s.charCodeAt(i)) return false;
  return true;
};

function pngSize(b: Uint8Array, v: DataView): Size | null {
  if (b.length < 24 || !ascii(b, 1, 'PNG') || !ascii(b, 12, 'IHDR')) return null;
  return { width: v.getUint32(16), height: v.getUint32(20) };
}

function webpSize(b: Uint8Array, v: DataView): Size | null {
  if (b.length < 16 || !ascii(b, 0, 'RIFF') || !ascii(b, 8, 'WEBP')) return null;
  const u24 = (at: number) => b[at]! | (b[at + 1]! << 8) | (b[at + 2]! << 16);
  if (ascii(b, 12, 'VP8X') && b.length >= 30) return { width: 1 + u24(24), height: 1 + u24(27) };
  if (ascii(b, 12, 'VP8L') && b.length >= 25) {
    const bits = v.getUint32(21, true);
    return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >>> 14) & 0x3fff) };
  }
  if (ascii(b, 12, 'VP8 ') && b.length >= 30) return { width: v.getUint16(26, true) & 0x3fff, height: v.getUint16(28, true) & 0x3fff };
  return null;
}

/** AVIF/HEIF: the largest `ispe` (image spatial extents) property, so a grid's full size counts. */
function avifSize(b: Uint8Array, v: DataView): Size | null {
  let best: Size | null = null;
  for (let i = 4; i + 16 <= b.length; i++) {
    if (b[i] !== 0x69 || !ascii(b, i, 'ispe')) continue; // 'i'
    const size = { width: v.getUint32(i + 8), height: v.getUint32(i + 12) };
    if (!best || size.width * size.height > best.width * best.height) best = size;
  }
  return best;
}

function gifSize(b: Uint8Array, v: DataView): Size | null {
  if (b.length < 10 || !ascii(b, 0, 'GIF8')) return null;
  return { width: v.getUint16(6, true), height: v.getUint16(8, true) };
}

export function headerSize(bytes: Uint8Array, kind: FileKind): Size | null {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  switch (kind) {
    case 'image/png':
      return pngSize(bytes, v);
    case 'image/jpeg':
      return jpegSize(bytes);
    case 'image/webp':
      return webpSize(bytes, v);
    case 'image/avif':
      return avifSize(bytes, v);
    case 'image/gif':
      return gifSize(bytes, v);
    default:
      return null;
  }
}

/** True when the header declares more than `max` pixels. Unknown headers are not judged here. */
export async function overPixelLimit(blob: Blob, kind: FileKind, max = MAX_PIXELS): Promise<boolean> {
  const size = headerSize(new Uint8Array(await blob.slice(0, HEADER_BYTES).arrayBuffer()), kind);
  return size !== null && size.width * size.height > max;
}
