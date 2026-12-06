/** A metadata value, kept typed so the page can format numbers and dates for its language. */
export type Val =
  | { readonly t: 'text'; readonly v: string }
  | { readonly t: 'num'; readonly v: number }
  | { readonly t: 'nums'; readonly v: readonly number[] }
  | { readonly t: 'date'; readonly v: Date }
  | { readonly t: 'bytes'; readonly v: number };
export interface Entry {
  readonly key: string;
  readonly value: Val;
}
export interface Group {
  /** exifr's segment name (ifd0, exif, gps…), or an XMP namespace prefix. */
  readonly id: string;
  readonly entries: readonly Entry[];
}

/** Known blocks in a sensible reading order; anything else is an XMP namespace and comes after. */
export const KNOWN = ['ifd0', 'exif', 'gps', 'interop', 'ifd1', 'iptc', 'icc', 'jfif', 'ihdr'] as const;
export type KnownGroup = (typeof KNOWN)[number];
export const isKnown = (id: string): id is KnownGroup => (KNOWN as readonly string[]).includes(id);

const MAX_TEXT = 2000;

export function toVal(v: unknown): Val | null {
  if (v === null || v === undefined) return null;
  if (v instanceof Date) return Number.isNaN(v.getTime()) ? null : { t: 'date', v };
  if (typeof v === 'number') return Number.isFinite(v) ? { t: 'num', v } : null;
  if (typeof v === 'bigint') return { t: 'text', v: v.toString() };
  if (typeof v === 'boolean') return { t: 'text', v: String(v) };
  if (typeof v === 'string') {
    // Strip control characters some cameras pad strings with.
    const s = v.replace(/[\p{Cc}]+/gu, ' ').trim();
    return s ? { t: 'text', v: s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT)}…` : s } : null;
  }
  if (v instanceof Uint8Array || v instanceof ArrayBuffer) return { t: 'bytes', v: v.byteLength };
  if (ArrayBuffer.isView(v)) return { t: 'bytes', v: v.byteLength };
  if (Array.isArray(v)) {
    if (v.length && v.every((x) => typeof x === 'number' && Number.isFinite(x))) return v.length > 16 ? { t: 'bytes', v: v.length } : { t: 'nums', v: v as number[] };
    const parts = v.map(toVal).filter((x): x is Val => x?.t === 'text');
    return parts.length ? { t: 'text', v: parts.map((p) => p.v as string).join(', ') } : null;
  }
  return null;
}

/** Nested values (XMP structures) become dotted keys. */
function entriesOf(obj: Record<string, unknown>, prefix = '', depth = 0, out: Entry[] = []): Entry[] {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date) && !ArrayBuffer.isView(v) && !(v instanceof ArrayBuffer)) {
      if (depth < 4) entriesOf(v as Record<string, unknown>, key, depth + 1, out);
      continue;
    }
    const val = toVal(v);
    if (val) out.push({ key, value: val });
  }
  return out;
}

const SKIP = new Set(['errors', 'x', 'rdf']);

/** exifr's per-segment output (mergeOutput: false) as ordered groups, empty ones dropped. */
export function flatten(raw: Record<string, unknown> | undefined | null): Group[] {
  if (!raw) return [];
  // 'errors' is the reader's own list; 'x' and 'rdf' are only the XMP envelope (namespace declarations).
  const ids = Object.keys(raw).filter((k) => !SKIP.has(k) && raw[k] && typeof raw[k] === 'object');
  ids.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
  return ids.map((id) => ({ id, entries: entriesOf(raw[id] as Record<string, unknown>) })).filter((g) => g.entries.length);
}
const rank = (id: string) => (isKnown(id) ? KNOWN.indexOf(id) : KNOWN.indexOf('iptc') + 0.5);

export const fieldCount = (groups: readonly Group[]) => groups.reduce((n, g) => n + g.entries.length, 0);

function find(groups: readonly Group[], keys: readonly string[], ids?: readonly string[]): Val | undefined {
  for (const k of keys)
    for (const g of groups) {
      if (ids && !ids.includes(g.id)) continue;
      const e = g.entries.find((x) => x.key === k);
      if (e) return e.value;
    }
  return undefined;
}
const text = (v: Val | undefined) => (v?.t === 'text' ? v.v : v?.t === 'num' ? String(v.v) : undefined);
const num = (v: Val | undefined) => (v?.t === 'num' ? v.v : undefined);

export interface Summary {
  readonly camera?: string;
  readonly lens?: string;
  readonly taken?: Val;
  readonly exposure?: number;
  readonly fNumber?: number;
  readonly iso?: number;
  readonly focal?: number;
  readonly width?: number;
  readonly height?: number;
  readonly software?: string;
  readonly author?: string;
  readonly serial?: string;
  readonly location?: { readonly lat: number; readonly lon: number; readonly alt?: number };
}

export function summarize(groups: readonly Group[]): Summary {
  const make = text(find(groups, ['Make']));
  const model = text(find(groups, ['Model']));
  const camera = make && model && model.toLowerCase().startsWith(make.toLowerCase()) ? model : [make, model].filter(Boolean).join(' ') || undefined;
  const lat = num(find(groups, ['latitude'], ['gps']));
  const lon = num(find(groups, ['longitude'], ['gps']));
  const altV = num(find(groups, ['GPSAltitude'], ['gps']));
  const below = find(groups, ['GPSAltitudeRef'], ['gps']);
  const alt = altV === undefined ? undefined : below?.t === 'num' && below.v === 1 ? -altV : altV;
  const taken = find(groups, ['DateTimeOriginal', 'CreateDate', 'DateCreated', 'ModifyDate']);
  const iso = find(groups, ['ISO', 'ISOSpeedRatings', 'PhotographicSensitivity']);
  const s = {
    camera,
    lens: text(find(groups, ['LensModel', 'Lens'])),
    taken: taken?.t === 'date' || taken?.t === 'text' ? taken : undefined,
    exposure: num(find(groups, ['ExposureTime'])),
    fNumber: num(find(groups, ['FNumber'])),
    iso: iso?.t === 'num' ? iso.v : iso?.t === 'nums' ? iso.v[0] : undefined,
    focal: num(find(groups, ['FocalLength'])),
    width: num(find(groups, ['ExifImageWidth', 'ImageWidth', 'PixelXDimension'])),
    height: num(find(groups, ['ExifImageHeight', 'ImageHeight', 'PixelYDimension'])),
    software: text(find(groups, ['Software', 'CreatorTool'])),
    author: text(find(groups, ['Artist', 'OwnerName', 'CameraOwnerName', 'creator', 'Byline', 'Copyright', 'rights'])),
    serial: text(find(groups, ['SerialNumber', 'BodySerialNumber', 'InternalSerialNumber', 'LensSerialNumber'])),
    location: lat !== undefined && lon !== undefined && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon, ...(alt !== undefined && { alt }) } : undefined,
  };
  return Object.fromEntries(Object.entries(s).filter(([, v]) => v !== undefined)) as Summary;
}

/** What a viewer of the photo could learn about whoever took it. */
export type Finding = 'location' | 'serial' | 'author' | 'device' | 'date' | 'software' | 'thumbnail';
export function findings(s: Summary, hasThumbnail: boolean): Finding[] {
  const out: Finding[] = [];
  if (s.location) out.push('location');
  if (s.serial) out.push('serial');
  if (s.author) out.push('author');
  if (s.camera) out.push('device');
  if (s.taken) out.push('date');
  if (s.software) out.push('software');
  if (hasThumbnail) out.push('thumbnail');
  return out;
}

/** Degrees, minutes and seconds of a coordinate (absolute value; the hemisphere is the sign). */
export function dms(deg: number): { d: number; m: number; s: number } {
  const a = Math.abs(deg);
  let d = Math.floor(a);
  let m = Math.floor((a - d) * 60);
  let s = Math.round(((a - d) * 60 - m) * 60 * 100) / 100;
  if (s >= 60) {
    s = 0;
    m++;
  }
  if (m >= 60) {
    m = 0;
    d++;
  }
  return { d, m, s };
}

/** Exposure as photographers write it: 1/250 for short times, plain seconds from 0.5 s up (null = use seconds). */
export function shutterFraction(seconds: number): number | null {
  if (!(seconds > 0) || seconds >= 0.5) return null;
  return Math.round(1 / seconds);
}

/** JSON export: dates as ISO strings, binary blocks as their size. */
export function toJson(groups: readonly Group[]): string {
  const out: Record<string, Record<string, unknown>> = {};
  for (const g of groups) {
    const o: Record<string, unknown> = {};
    for (const { key, value: v } of g.entries) o[key] = v.t === 'date' ? v.v.toISOString() : v.t === 'bytes' ? `(${v.v} bytes)` : v.v;
    out[g.id] = o;
  }
  return `${JSON.stringify(out, null, 2)}\n`;
}

export function outputName(name: string): string {
  const dot = name.lastIndexOf('.');
  return `${dot > 0 ? name.slice(0, dot) : name || 'image'}-metadata.json`;
}

const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0));
const XMP_NS = ascii('http://ns.adobe.com/xap/1.0/\0');

/**
 * The metadata of a WebP (its EXIF, XMP and ICC chunks) rewrapped as JPEG segments, because the
 * reader understands those and not RIFF. No pixels are involved. Null if it isn't a WebP or has none.
 */
export function webpMetadataAsJpeg(bytes: Uint8Array): Uint8Array | null {
  if (bytes.length < 12 || String.fromCharCode(...bytes.subarray(0, 4)) !== 'RIFF' || String.fromCharCode(...bytes.subarray(8, 12)) !== 'WEBP') return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const segs: number[][] = [];
  const seg = (marker: number, head: number[], body: Uint8Array) => {
    const len = 2 + head.length + body.length;
    if (len > 0xffff) return; // one JPEG segment can't hold it; skipped rather than cut
    segs.push([0xff, marker, len >> 8, len & 0xff, ...head, ...body]);
  };
  let i = 12;
  while (i + 8 <= bytes.length) {
    const id = String.fromCharCode(...bytes.subarray(i, i + 4));
    const size = view.getUint32(i + 4, true);
    const data = bytes.subarray(i + 8, Math.min(bytes.length, i + 8 + size));
    if (id === 'EXIF') {
      const hasHeader = data.length >= 6 && String.fromCharCode(...data.subarray(0, 6)) === 'Exif\0\0';
      seg(0xe1, ascii('Exif\0\0'), hasHeader ? data.subarray(6) : data);
    } else if (id === 'XMP ') seg(0xe1, XMP_NS, data);
    else if (id === 'ICCP') seg(0xe2, [...ascii('ICC_PROFILE\0'), 1, 1], data);
    i += 8 + size + (size & 1);
  }
  if (!segs.length) return null;
  return new Uint8Array([0xff, 0xd8, ...segs.flat(), 0xff, 0xd9]);
}
