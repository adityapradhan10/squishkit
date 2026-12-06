/**
 * Lossless metadata removal. The image data is copied byte for byte; only metadata blocks are
 * dropped, so quality and size of the picture itself never change.
 *
 * JPEG: drops APP1 (EXIF, XMP), APP13 (IPTC), COM, other APPn, a JFIF thumbnail and anything after
 *       the end marker. Keeps JFIF (without its thumbnail), Adobe (colour transform) and, optionally, the ICC profile.
 * PNG:  drops tEXt/zTXt/iTXt, eXIf, tIME and unknown ancillary chunks; keeps rendering chunks.
 * WebP: drops EXIF, XMP and unknown chunks from extended files and fixes the header flags.
 *
 * Orientation can be kept: a tiny new EXIF block holding only the rotation is written back.
 */

export type Block = 'exif' | 'xmp' | 'iptc' | 'comment' | 'text' | 'time' | 'icc' | 'trailer' | 'other';

export interface Report {
  /** Decimal degrees. */
  gps?: { lat: number; lon: number };
  camera?: string;
  lens?: string;
  /** As written in the file: "YYYY:MM:DD HH:MM:SS". */
  taken?: string;
  software?: string;
  author?: string;
  serial?: string;
  orientation?: number;
  /** PNG text keys, e.g. "Software", "parameters". */
  textKeys: string[];
  /** Kinds of blocks found (and removed, unless kept by an option). */
  found: Block[];
}

export interface StripOptions {
  keepIcc: boolean;
  keepOrientation: boolean;
}

export const DEFAULTS: StripOptions = { keepIcc: true, keepOrientation: true };

export class StripError extends Error {
  constructor(readonly code: 'corrupt' | 'unsupported') {
    super(code);
    this.name = 'StripError';
  }
}

export interface StripResult {
  bytes: Uint8Array;
  report: Report;
}

export function strip(input: Uint8Array, kind: string, options: StripOptions = DEFAULTS): StripResult {
  if (kind === 'image/jpeg') return stripJpeg(input, options);
  if (kind === 'image/png') return stripPng(input, options);
  if (kind === 'image/webp') return stripWebp(input, options);
  throw new StripError('unsupported');
}

/* ------------------------------------------------------------------ helpers */

const ascii = (b: Uint8Array, start: number, len: number) => {
  let s = '';
  for (let i = start; i < start + len && i < b.length; i++) s += String.fromCharCode(b[i]!);
  return s;
};

const startsWith = (b: Uint8Array, at: number, sig: string) => ascii(b, at, sig.length) === sig;

function concat(parts: Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

const emptyReport = (): Report => ({ textKeys: [], found: [] });
const mark = (r: Report, b: Block) => {
  if (!r.found.includes(b)) r.found.push(b);
};

/* --------------------------------------------------------------------- EXIF */

/** Reads the interesting fields of a TIFF/EXIF structure. Never throws; bad offsets are skipped. */
export function readExif(tiff: Uint8Array, report: Report) {
  if (tiff.length < 8) return;
  const le = tiff[0] === 0x49 && tiff[1] === 0x49;
  if (!le && !(tiff[0] === 0x4d && tiff[1] === 0x4d)) return;
  const dv = new DataView(tiff.buffer, tiff.byteOffset, tiff.byteLength);
  const u16 = (o: number) => (o + 2 <= tiff.length ? dv.getUint16(o, le) : 0);
  const u32 = (o: number) => (o + 4 <= tiff.length ? dv.getUint32(o, le) : 0);
  const size = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8, 4, 8];

  type Entry = { type: number; count: number; at: number };
  const ifd = (offset: number): Map<number, Entry> => {
    const map = new Map<number, Entry>();
    if (offset < 8 || offset + 2 > tiff.length) return map;
    const n = Math.min(u16(offset), 512);
    for (let i = 0; i < n; i++) {
      const e = offset + 2 + i * 12;
      if (e + 12 > tiff.length) break;
      const type = u16(e + 2);
      const count = u32(e + 4);
      const bytes = (size[type] ?? 1) * count;
      map.set(u16(e), { type, count, at: bytes <= 4 ? e + 8 : u32(e + 8) });
    }
    return map;
  };
  const str = (m: Map<number, Entry>, tag: number) => {
    const e = m.get(tag);
    if (!e || e.type !== 2 || e.at + e.count > tiff.length) return undefined;
    const s = new TextDecoder('utf-8', { fatal: false }).decode(tiff.subarray(e.at, e.at + e.count)).replace(/\0+$/, '').trim();
    return s || undefined;
  };
  const num = (m: Map<number, Entry>, tag: number) => {
    const e = m.get(tag);
    if (!e) return undefined;
    return e.type === 3 ? u16(e.at) : e.type === 4 ? u32(e.at) : undefined;
  };
  const rationals = (m: Map<number, Entry>, tag: number, n: number) => {
    const e = m.get(tag);
    if (!e || e.type !== 5 || e.count < n || e.at + n * 8 > tiff.length) return undefined;
    return Array.from({ length: n }, (_, i) => {
      const d = u32(e.at + i * 8 + 4);
      return d ? u32(e.at + i * 8) / d : 0;
    });
  };

  const ifd0 = ifd(u32(4));
  const make = str(ifd0, 0x010f);
  const model = str(ifd0, 0x0110);
  const camera = make && model && !model.toLowerCase().startsWith(make.toLowerCase().split(' ')[0]!) ? `${make} ${model}` : (model ?? make);
  if (camera) report.camera = camera;
  const software = str(ifd0, 0x0131);
  if (software) report.software = software;
  const author = [str(ifd0, 0x013b), str(ifd0, 0x8298)].filter(Boolean).join(' · ');
  if (author) report.author = author;
  const orientation = num(ifd0, 0x0112);
  if (orientation && orientation >= 1 && orientation <= 8) report.orientation = orientation;
  let taken = str(ifd0, 0x0132);

  const exifIfd = num(ifd0, 0x8769);
  if (exifIfd) {
    const ex = ifd(exifIfd);
    taken = str(ex, 0x9003) ?? str(ex, 0x9004) ?? taken;
    const lens = str(ex, 0xa434);
    if (lens) report.lens = lens;
    const serial = str(ex, 0xa431);
    if (serial) report.serial = serial;
  }
  if (taken) report.taken = taken;

  const gpsIfd = num(ifd0, 0x8825);
  if (gpsIfd) {
    const g = ifd(gpsIfd);
    const lat = rationals(g, 2, 3);
    const lon = rationals(g, 4, 3);
    if (lat && lon) {
      const deg = (v: number[]) => v[0]! + v[1]! / 60 + v[2]! / 3600;
      const la = deg(lat) * (ascii(tiff, g.get(1)?.at ?? 0, 1) === 'S' ? -1 : 1);
      const lo = deg(lon) * (ascii(tiff, g.get(3)?.at ?? 0, 1) === 'W' ? -1 : 1);
      if (Number.isFinite(la) && Number.isFinite(lo) && (la !== 0 || lo !== 0)) report.gps = { lat: la, lon: lo };
    }
  }
}

/** A minimal big-endian TIFF holding only the Orientation tag. */
export function orientationTiff(orientation: number): Uint8Array {
  return new Uint8Array([0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, orientation, 0, 0, 0, 0, 0, 0, 0, 0]);
}

/* --------------------------------------------------------------------- JPEG */

function stripJpeg(b: Uint8Array, o: StripOptions): StripResult {
  if (b[0] !== 0xff || b[1] !== 0xd8) throw new StripError('corrupt');
  const report = emptyReport();
  const parts: Uint8Array[] = [b.subarray(0, 2)];
  let insertAt = 1; // index in parts after which a new EXIF block goes (after SOI / JFIF)
  let p = 2;
  let sawImage = false;
  let ended = false;

  while (p < b.length) {
    if (b[p] !== 0xff) throw new StripError('corrupt');
    const m = b[p + 1]!;
    if (m === 0xff) {
      p++; // fill byte
      continue;
    }
    if (m === 0xd9) {
      parts.push(b.subarray(p, p + 2));
      p += 2;
      ended = true;
      break;
    }
    if (m === 0x01 || (m >= 0xd0 && m <= 0xd7)) {
      parts.push(b.subarray(p, p + 2));
      p += 2;
      continue;
    }
    if (p + 4 > b.length) throw new StripError('corrupt');
    const len = (b[p + 2]! << 8) | b[p + 3]!;
    const end = p + 2 + len;
    if (len < 2 || end > b.length) throw new StripError('corrupt');
    const seg = b.subarray(p, end);
    const body = p + 4;

    let keep = true;
    let replacement: Uint8Array | null = null;
    if (m === 0xe0) {
      keep = startsWith(b, body, 'JFIF\0');
      if (!keep) mark(report, 'other');
      else {
        if (parts.length === insertAt) insertAt = parts.length + 1;
        // JFIF can carry a thumbnail of the original picture after its 14 fixed bytes: drop it.
        if (len > 16) {
          mark(report, 'other');
          replacement = new Uint8Array(18);
          replacement.set([0xff, 0xe0, 0, 16]);
          replacement.set(b.subarray(body, body + 12), 4);
        }
      }
    } else if (m === 0xe1) {
      keep = false;
      if (startsWith(b, body, 'Exif\0')) {
        mark(report, 'exif');
        readExif(b.subarray(body + 6, end), report);
      } else if (startsWith(b, body, 'http://ns.adobe.com/')) mark(report, 'xmp');
      else mark(report, 'other');
    } else if (m === 0xe2 && startsWith(b, body, 'ICC_PROFILE\0')) {
      mark(report, 'icc');
      keep = o.keepIcc;
    } else if (m === 0xed) {
      keep = false;
      mark(report, 'iptc');
    } else if (m === 0xee) {
      keep = startsWith(b, body, 'Adobe');
      if (!keep) mark(report, 'other');
    } else if (m >= 0xe2 && m <= 0xef) {
      keep = false;
      mark(report, 'other');
    } else if (m === 0xfe) {
      keep = false;
      mark(report, 'comment');
    }
    if (keep) parts.push(replacement ?? seg);
    p = end;

    if (m === 0xda) {
      // Entropy-coded data runs until the next real marker (not FF00, RSTn or fill bytes).
      sawImage = true;
      let q = p;
      while (q < b.length - 1) {
        if (b[q] === 0xff) {
          const n = b[q + 1]!;
          if (n !== 0x00 && !(n >= 0xd0 && n <= 0xd7) && n !== 0xff) break;
        }
        q++;
      }
      if (q >= b.length - 1) throw new StripError('corrupt');
      parts.push(b.subarray(p, q));
      p = q;
    }
  }
  if (!sawImage || !ended) throw new StripError('corrupt');
  if (p < b.length && b.subarray(p).some((x) => x !== 0)) mark(report, 'trailer');

  if (o.keepOrientation && report.orientation && report.orientation !== 1) {
    const tiff = orientationTiff(report.orientation);
    const len = 2 + 6 + tiff.length;
    const app1 = concat([new Uint8Array([0xff, 0xe1, len >> 8, len & 0xff]), new TextEncoder().encode('Exif\0\0'), tiff]);
    parts.splice(insertAt, 0, app1);
  }
  return { bytes: concat(parts), report };
}

/* ---------------------------------------------------------------------- PNG */

const PNG_SIG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const PNG_KEEP = new Set(['IHDR', 'PLTE', 'IDAT', 'IEND', 'tRNS', 'cHRM', 'gAMA', 'sRGB', 'sBIT', 'bKGD', 'pHYs', 'hIST', 'sPLT', 'acTL', 'fcTL', 'fdAT', 'cICP', 'mDCv', 'cLLi']);

let crcTable: Uint32Array | null = null;
export function crc32(bytes: Uint8Array): number {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      crcTable[n] = c >>> 0;
    }
  }
  let c = 0xffffffff;
  for (const x of bytes) c = crcTable[(c ^ x) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function pngChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  dv.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

function stripPng(b: Uint8Array, o: StripOptions): StripResult {
  if (b.length < 8 || PNG_SIG.some((x, i) => b[i] !== x)) throw new StripError('corrupt');
  const report = emptyReport();
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const parts: Uint8Array[] = [b.subarray(0, 8)];
  let p = 8;
  let ended = false;
  let firstIdat = -1;
  while (p + 12 <= b.length) {
    const len = dv.getUint32(p);
    const type = ascii(b, p + 4, 4);
    const end = p + 12 + len;
    if (end > b.length || !/^[A-Za-z]{4}$/.test(type)) throw new StripError('corrupt');
    const data = b.subarray(p + 8, p + 8 + len);
    let keep = PNG_KEEP.has(type);
    if (type === 'iCCP') {
      mark(report, 'icc');
      keep = o.keepIcc;
    } else if (type === 'tEXt' || type === 'zTXt' || type === 'iTXt') {
      mark(report, 'text');
      const nul = data.indexOf(0);
      const key = ascii(data, 0, nul < 0 ? Math.min(79, data.length) : nul);
      if (key === 'XML:com.adobe.xmp') mark(report, 'xmp');
      else if (key && !report.textKeys.includes(key)) report.textKeys.push(key);
    } else if (type === 'eXIf') {
      mark(report, 'exif');
      readExif(data, report);
    } else if (type === 'tIME') mark(report, 'time');
    else if (!keep) {
      // Unknown critical chunks (uppercase first letter) can't be dropped safely.
      if (type.charCodeAt(0) < 0x61) keep = true;
      else mark(report, 'other');
    }
    if (type === 'IDAT' && firstIdat < 0) firstIdat = parts.length;
    if (keep) parts.push(b.subarray(p, end));
    p = end;
    if (type === 'IEND') {
      ended = true;
      break;
    }
  }
  if (!ended || firstIdat < 0) throw new StripError('corrupt');
  if (p < b.length) mark(report, 'trailer');
  if (o.keepOrientation && report.orientation && report.orientation !== 1) {
    parts.splice(firstIdat, 0, pngChunk('eXIf', orientationTiff(report.orientation)));
  }
  return { bytes: concat(parts), report };
}

/* --------------------------------------------------------------------- WebP */

const WEBP_KEEP = new Set(['VP8 ', 'VP8L', 'VP8X', 'ALPH', 'ANIM', 'ANMF', 'ICCP']);

function webpChunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(8 + data.length + (data.length & 1));
  for (let i = 0; i < 4; i++) out[i] = type.charCodeAt(i);
  new DataView(out.buffer).setUint32(4, data.length, true);
  out.set(data, 8);
  return out;
}

function stripWebp(b: Uint8Array, o: StripOptions): StripResult {
  if (b.length < 20 || !startsWith(b, 0, 'RIFF') || !startsWith(b, 8, 'WEBP')) throw new StripError('corrupt');
  const report = emptyReport();
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const riffEnd = Math.min(b.length, 8 + dv.getUint32(4, true));
  const chunks: Uint8Array[] = [];
  let vp8x: Uint8Array | null = null;
  let hasImage = false;
  let p = 12;
  while (p + 8 <= riffEnd) {
    const type = ascii(b, p, 4);
    const len = dv.getUint32(p + 4, true);
    const end = p + 8 + len + (len & 1);
    if (p + 8 + len > riffEnd) throw new StripError('corrupt');
    const data = b.subarray(p + 8, p + 8 + len);
    let keep = WEBP_KEEP.has(type);
    if (type === 'EXIF') {
      mark(report, 'exif');
      // Some writers keep the JPEG-style "Exif\0\0" prefix.
      readExif(startsWith(data, 0, 'Exif\0') ? data.subarray(6) : data, report);
    } else if (type === 'XMP ') mark(report, 'xmp');
    else if (type === 'ICCP') {
      mark(report, 'icc');
      keep = o.keepIcc;
    } else if (!keep) mark(report, 'other');
    if (type === 'VP8 ' || type === 'VP8L' || type === 'ANMF') hasImage = true;
    if (keep) {
      // Copy so we can edit flags without touching the input.
      const chunk = b.slice(p, Math.min(end, riffEnd));
      if (type === 'VP8X') vp8x = chunk;
      chunks.push(chunk);
    }
    p = end;
  }
  if (!hasImage) throw new StripError('corrupt');
  if (p < b.length - 1) mark(report, 'trailer');

  const orient = o.keepOrientation && report.orientation && report.orientation !== 1 ? report.orientation : 0;
  if (orient && vp8x) chunks.push(webpChunk('EXIF', orientationTiff(orient)));
  if (vp8x) {
    const flags = vp8x[8]!;
    const icc = chunks.some((c) => startsWith(c, 0, 'ICCP'));
    vp8x[8] = (flags & ~0x2c) | (icc ? 0x20 : 0) | (orient ? 0x08 : 0);
  }
  const body = concat(chunks);
  const head = new Uint8Array(12);
  head.set(b.subarray(0, 12));
  new DataView(head.buffer).setUint32(4, body.length + 4, true);
  return { bytes: concat([head, body]), report };
}
