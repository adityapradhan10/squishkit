/**
 * Finds what a video file holds besides picture and sound: subtitles, chapters and data tracks.
 * Mediabunny doesn't report these (and so can't carry them over), and the page has to say what won't
 * be kept. Only headers are read, a few bytes at a time, so a large file costs nothing.
 */
export interface Extras {
  readonly subtitles: number;
  readonly chapters: boolean;
  /** Camera motion, timecode and the like. */
  readonly data: boolean;
  /** Attached files that aren't cover pictures, such as subtitle fonts. */
  readonly attachments: boolean;
}

type Found = Omit<Extras, 'attachments'>;

/** A box (MP4, MOV) or element (MKV, WebM): where its contents start and end. */
interface Part {
  readonly id: number;
  readonly start: number;
  readonly end: number;
}

/** Contents and size as a header gives them; null: not a header. */
interface Header {
  readonly id: number;
  readonly head: number;
  readonly size: number;
}

/** More parts than this side by side is not a real video. */
const MAX_PARTS = 2000;

async function view(file: Blob, at: number, length: number): Promise<DataView> {
  return new DataView(await file.slice(at, at + length).arrayBuffer());
}

/** The parts between two offsets, up to and including one with the id `last`. */
async function partsOf(file: Blob, within: { start: number; end: number }, o: { header: (v: DataView, room: number) => Header | null; last?: number }): Promise<Part[]> {
  const parts: Part[] = [];
  let at = within.start;
  while (at < within.end && parts.length < MAX_PARTS && parts.at(-1)?.id !== (o.last ?? -1)) {
    const h = o.header(await view(file, at, 16), within.end - at);
    if (!h) break;
    const start = at + h.head;
    at = Math.min(within.end, start + h.size);
    parts.push({ id: h.id, start, end: at });
  }
  return parts;
}

const fourCC = (s: string) => [...s].reduce((n, c) => n * 256 + c.charCodeAt(0), 0);

function boxHeader(v: DataView, room: number): Header | null {
  if (v.byteLength < 8) return null;
  const [size, id] = [v.getUint32(0), v.getUint32(4)];
  // 0: up to the end; 1: the real size follows, in eight bytes.
  if (size === 0) return { id, head: 8, size: room - 8 };
  if (size !== 1) return size >= 8 ? { id, head: 8, size: size - 8 } : null;
  const long = v.byteLength === 16 ? Number(v.getBigUint64(8)) : 0;
  return long >= 16 ? { id, head: 16, size: long - 16 } : null;
}

const boxes = (file: Blob, within: { start: number; end: number }, last?: string) => partsOf(file, within, { header: boxHeader, ...(last && { last: fourCC(last) }) });

/** The contents of the first box at a path inside another, such as mdia/hdlr. */
async function inside(file: Blob, from: Part, path: readonly string[]): Promise<Part | null> {
  let part: Part | undefined = from;
  for (const name of path) {
    part = (await boxes(file, part)).find((b) => b.id === fourCC(name));
    if (!part) return null;
  }
  return part;
}

/** A track's number, what kind it is ("vide", "soun", "sbtl"…) and which tracks hold its chapter names. */
async function isoTrack(file: Blob, trak: Part) {
  const [tkhd, hdlr, chap] = await Promise.all([inside(file, trak, ['tkhd']), inside(file, trak, ['mdia', 'hdlr']), inside(file, trak, ['tref', 'chap'])]);
  const head = tkhd && (await view(file, tkhd.start, 24));
  const refs = chap && (await view(file, chap.start, Math.min(64, chap.end - chap.start)));
  return {
    id: head?.byteLength === 24 ? head.getUint32(head.getUint8(0) === 1 ? 20 : 12) : 0,
    kind: hdlr ? (await view(file, hdlr.start, 12)).getUint32(8) : 0,
    chapters: refs ? Array.from({ length: Math.floor(refs.byteLength / 4) }, (_, i) => refs.getUint32(i * 4)) : [],
  };
}

const PICTURE_OR_SOUND = [fourCC('vide'), fourCC('soun')];
const SUBTITLES = [fourCC('sbtl'), fourCC('subt'), fourCC('text'), fourCC('clcp'), fourCC('subp')];

async function isoExtras(file: Blob): Promise<Found> {
  const moov = (await boxes(file, { start: 0, end: file.size }, 'moov')).find((b) => b.id === fourCC('moov'));
  if (!moov) return NOTHING;
  const tracks = await Promise.all((await boxes(file, moov)).filter((b) => b.id === fourCC('trak')).map((b) => isoTrack(file, b)));
  const chapterTracks = new Set(tracks.flatMap((t) => t.chapters));
  const others = tracks.filter((t) => !PICTURE_OR_SOUND.includes(t.kind) && !chapterTracks.has(t.id));
  const subtitles = others.filter((t) => SUBTITLES.includes(t.kind)).length;
  return { subtitles, data: others.length > subtitles, chapters: chapterTracks.size > 0 || (await inside(file, moov, ['udta', 'chpl'])) !== null };
}

const SEGMENT = 0x18538067;
const SEEK_HEAD = 0x114d9b74;
const SEEK_ID = 0x53ab;
const CLUSTER = 0x1f43b675;
const TRACKS = 0x1654ae6b;
const TRACK_TYPE = 0x83;
const CHAPTERS = 0x1043a770;
/** Matroska track types: 1 video, 2 audio, 17 subtitles. */
const MKV_SUBTITLES = 17;

/** The bytes of a Matroska number: the position of the first set bit of its first byte. */
const vintLength = (v: DataView, at: number) => (at < v.byteLength ? Math.clz32(v.getUint8(at)) - 23 : 9);
const uint = (v: DataView, from = 0, to = v.byteLength) => Array.from({ length: to - from }, (_, i) => v.getUint8(from + i)).reduce((n, b) => n * 256 + b, 0);

function elementHeader(v: DataView, room: number): Header | null {
  const idLength = vintLength(v, 0);
  if (idLength > 4) return null;
  const sizeLength = vintLength(v, idLength);
  const head = idLength + sizeLength;
  if (sizeLength > 8 || head > v.byteLength) return null;
  const full = 2 ** (7 * sizeLength);
  // The first byte's marker bit is left out of the sum: with it, a long size would lose its last digits.
  const first = v.getUint8(idLength) % 2 ** (8 - sizeLength);
  const size = first * 256 ** (sizeLength - 1) + uint(v, idLength + 1, head);
  // All ones: the size isn't known, so it runs to the end.
  return { id: uint(v, 0, idLength), head, size: size >= full - 1 ? room - head : size };
}

const elements = (file: Blob, within: { start: number; end: number }, last?: number) => partsOf(file, within, { header: elementHeader, ...(last && { last }) });

/** The numbers stored two levels down: in each entry of a list, the element with this id. */
async function numbersIn(file: Blob, list: Part | undefined, id: number): Promise<number[]> {
  const entries = await Promise.all((list ? await elements(file, list) : []).map((e) => elements(file, e)));
  const found = entries.flat().filter((e) => e.id === id);
  return Promise.all(found.map(async (e) => uint(await view(file, e.start, Math.min(8, e.end - e.start)))));
}

async function mkvExtras(file: Blob): Promise<Found> {
  const segment = (await elements(file, { start: 0, end: file.size }, SEGMENT)).find((e) => e.id === SEGMENT);
  if (!segment) return NOTHING;
  // What comes after the first picture is listed in the seek head.
  const parts = await elements(file, segment, CLUSTER);
  const part = (id: number) => parts.find((e) => e.id === id);
  const types = await numbersIn(file, part(TRACKS), TRACK_TYPE);
  const listed = await numbersIn(file, part(SEEK_HEAD), SEEK_ID);
  return { subtitles: types.filter((t) => t === MKV_SUBTITLES).length, data: types.some((t) => t > 2 && t !== MKV_SUBTITLES), chapters: [...listed, ...parts.map((e) => e.id)].includes(CHAPTERS) };
}

const NOTHING: Found = { subtitles: 0, chapters: false, data: false };

/** Damaged headers count as nothing found: whether the file can be used at all is Mediabunny's to say. */
export function findExtras(file: Blob, matroska: boolean): Promise<Found> {
  return (matroska ? mkvExtras(file) : isoExtras(file)).catch(() => NOTHING);
}
