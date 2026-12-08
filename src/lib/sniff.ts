import { frameKind } from './audio-sniff';
import type { FileKind, TextKind } from './tool';

/** How many leading bytes `sniffBytes` needs. */
export const SNIFF_BYTES = 1024;

const ascii = (b: Uint8Array, at: number, len: number) => String.fromCharCode(...b.subarray(at, at + len));
const startsWith = (b: Uint8Array, sig: readonly number[], at = 0) => sig.every((v, i) => b[at + i] === v);

const HEIF_BRANDS = new Set(['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'hevm', 'hevs']);
/** ISO media files that name themselves audio: M4A, audiobooks and friends. Others (voice recorders) use a video brand. */
const AUDIO_BRANDS = new Set(['M4A ', 'M4B ', 'M4P ', 'F4A ', 'F4B ']);
/** Still images (HEIF) of a kind we don't know. */
const STILL_BRANDS = new Set(['mif1', 'msf1']);
const OLD_QT_BOXES = new Set(['moov', 'mdat', 'wide']);
const EBML = [0x1a, 0x45, 0xdf, 0xa3];

/** An ISO base media file (it starts with an ftyp box): AVIF, HEIC, MP4, M4A or QuickTime. */
function isoKind(b: Uint8Array): FileKind | null {
  const size = b.length >= 4 ? new DataView(b.buffer, b.byteOffset, b.length).getUint32(0) : 0;
  const major = ascii(b, 8, 4);
  const brands = [major];
  for (let i = 16; i + 4 <= Math.min(size, b.length); i += 4) brands.push(ascii(b, i, 4));
  if (brands.some((x) => x === 'avif' || x === 'avis')) return 'image/avif';
  if (brands.some((x) => HEIF_BRANDS.has(x))) return 'image/heic';
  if (major === 'qt  ') return 'video/quicktime';
  if (AUDIO_BRANDS.has(major)) return 'audio/mp4';
  return STILL_BRANDS.has(major) ? null : 'video/mp4';
}

/** A Matroska file: its EBML header names the flavour (WebM is a subset of Matroska). */
function ebmlKind(b: Uint8Array): FileKind | null {
  const head = ascii(b, 0, 64);
  if (head.includes('webm')) return 'video/webm';
  return head.includes('matroska') ? 'video/x-matroska' : null;
}

/** An audio file that starts with a signature. An ID3 tag nearly always means MP3 (a few FLAC and AAC files have one too). */
function audioKind(b: Uint8Array): FileKind | null {
  const start = ascii(b, 0, 4);
  if (start === 'fLaC') return 'audio/flac';
  if (start === 'OggS') return 'audio/ogg';
  if (['RIFF', 'RIFX', 'RF64'].includes(start) && ascii(b, 8, 4) === 'WAVE') return 'audio/wav';
  return start.startsWith('ID3') ? 'audio/mpeg' : null;
}

const SVG = /^\uFEFF?\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*|<!DOCTYPE[^>]*>\s*)*<svg[\s>]/i;

/** Types found by looking further than a signature at the start. */
function kindInside(b: Uint8Array): FileKind | null {
  const head = new TextDecoder('utf-8', { fatal: false }).decode(b.subarray(0, SNIFF_BYTES));
  // PDF readers accept the header anywhere in the first 1 KB.
  if (head.includes('%PDF-')) return 'application/pdf';
  return SVG.test(head) ? 'image/svg+xml' : frameKind(b);
}

/**
 * Detects a file's real type from its first bytes. File names and browser-reported MIME types are
 * never trusted. Returns null for anything we don't recognise.
 */
export function sniffBytes(b: Uint8Array): FileKind | null {
  if (startsWith(b, [0xff, 0xd8, 0xff])) return 'image/jpeg';
  if (startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png';
  if (ascii(b, 0, 6) === 'GIF87a' || ascii(b, 0, 6) === 'GIF89a') return 'image/gif';
  if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'WEBP') return 'image/webp';
  if (ascii(b, 4, 4) === 'ftyp') return isoKind(b);
  // QuickTime files from before the ftyp box start straight with one of these.
  if (OLD_QT_BOXES.has(ascii(b, 4, 4))) return 'video/quicktime';
  if (startsWith(b, EBML)) return ebmlKind(b);
  if (ascii(b, 0, 2) === 'BM' && b.length >= 14) return 'image/bmp';
  if (startsWith(b, [0x50, 0x4b, 0x03, 0x04]) || startsWith(b, [0x50, 0x4b, 0x05, 0x06])) return 'application/zip';
  return audioKind(b) ?? kindInside(b);
}

const ASF = [0x30, 0x26, 0xb2, 0x75, 0x8e, 0x66, 0xcf, 0x11];

/** The name of an old video format that browsers can't open and no tool accepts; null for anything else. */
export function oldVideoFormat(b: Uint8Array): string | null {
  if (ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 4) === 'AVI ') return 'AVI';
  if (ascii(b, 0, 4) === 'FLV\x01') return 'FLV';
  return startsWith(b, ASF) ? 'WMV' : null;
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
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
  'video/webm': 'webm',
  'video/x-matroska': 'mkv',
  'audio/mpeg': 'mp3',
  'audio/wav': 'wav',
  'audio/mp4': 'm4a',
  'audio/ogg': 'ogg',
  'audio/flac': 'flac',
  'audio/aac': 'aac',
  'audio/x-matroska': 'mka',
};

/** A file's first bytes, as many as the checks above need. */
export async function readHead(file: Blob): Promise<Uint8Array> {
  return new Uint8Array(await file.slice(0, SNIFF_BYTES).arrayBuffer());
}

export async function sniffFile(file: Blob): Promise<FileKind | null> {
  return sniffBytes(await readHead(file));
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
