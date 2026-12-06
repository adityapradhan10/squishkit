import type { FileKind, TextKind } from './tool';

/** How many leading bytes `sniffBytes` needs. */
export const SNIFF_BYTES = 1024;

const ascii = (b: Uint8Array, at: number, len: number) => String.fromCharCode(...b.subarray(at, at + len));
const startsWith = (b: Uint8Array, sig: readonly number[], at = 0) => sig.every((v, i) => b[at + i] === v);

const HEIF_BRANDS = new Set(['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'hevm', 'hevs']);

/**
 * Detects a file's real type from its first bytes. File names and browser-reported MIME types are
 * never trusted. Returns null for anything we don't recognise.
 */
export function sniffBytes(b: Uint8Array): FileKind | null {
  if (startsWith(b, [0xff, 0xd8, 0xff])) return 'image/jpeg';
  if (startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png';
  if (ascii(b, 0, 6) === 'GIF87a' || ascii(b, 0, 6) === 'GIF89a') return 'image/gif';
  if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') return 'image/webp';
  if (ascii(b, 4, 4) === 'ftyp') {
    const size = ((b[0] ?? 0) << 24) | ((b[1] ?? 0) << 16) | ((b[2] ?? 0) << 8) | (b[3] ?? 0);
    const brands = [ascii(b, 8, 4)];
    for (let i = 16; i + 4 <= Math.min(size, b.length); i += 4) brands.push(ascii(b, i, 4));
    if (brands.includes('avif') || brands.includes('avis')) return 'image/avif';
    if (brands.some((x) => HEIF_BRANDS.has(x))) return 'image/heic';
    return null;
  }
  if (ascii(b, 0, 2) === 'BM' && b.length >= 14) return 'image/bmp';
  if (startsWith(b, [0x50, 0x4b, 0x03, 0x04]) || startsWith(b, [0x50, 0x4b, 0x05, 0x06])) return 'application/zip';
  const head = new TextDecoder('utf-8', { fatal: false }).decode(b.subarray(0, SNIFF_BYTES));
  // PDF readers accept the header anywhere in the first 1 KB.
  if (head.includes('%PDF-')) return 'application/pdf';
  if (/^\uFEFF?\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*|<!DOCTYPE[^>]*>\s*)*<svg[\s>]/i.test(head)) return 'image/svg+xml';
  return null;
}

/** A file extension for each kind we can detect. */
export const kindExt: Record<FileKind, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
  'image/gif': 'gif',
  'image/bmp': 'bmp',
  'image/heic': 'heic',
  'image/svg+xml': 'svg',
  'application/pdf': 'pdf',
  'application/zip': 'zip',
};

export async function sniffFile(file: Blob): Promise<FileKind | null> {
  const buf = await file.slice(0, SNIFF_BYTES).arrayBuffer();
  return sniffBytes(new Uint8Array(buf));
}

const JWT = /^[A-Za-z0-9_-]{2,}\.[A-Za-z0-9_-]{2,}\.[A-Za-z0-9_-]*$/;

export function base64UrlDecode(part: string): Uint8Array {
  const b64 = part.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** What a pasted/dropped piece of text looks like. Always includes 'text'. */
export function sniffText(text: string): TextKind[] {
  const s = text.trim();
  const kinds: TextKind[] = [];
  if (JWT.test(s)) {
    try {
      const header = JSON.parse(new TextDecoder().decode(base64UrlDecode(s.split('.')[0] ?? ''))) as unknown;
      if (header && typeof header === 'object' && 'alg' in header) kinds.push('jwt');
    } catch {
      /* not a JWT */
    }
  }
  if ((s.startsWith('{') && s.endsWith('}')) || (s.startsWith('[') && s.endsWith(']'))) {
    try {
      JSON.parse(s);
      kinds.push('json');
    } catch {
      /* still offered as text; the JSON tool will show the error */
      kinds.push('json');
    }
  }
  kinds.push('text');
  return kinds;
}
