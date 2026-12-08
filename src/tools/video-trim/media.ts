/**
 * The Mediabunny side of the trimmer. Runs in the worker (and in Node for the tests); never on the
 * page. The input is read a piece at a time through a BlobSource, so a large file is never loaded
 * whole; the clip is written into a ChunkFile.
 */
import {
  BlobSource,
  Conversion,
  EncodedPacketSink,
  getFirstEncodableVideoCodec,
  Input,
  MATROSKA,
  MkvOutputFormat,
  MovOutputFormat,
  MP4,
  Mp4OutputFormat,
  Output,
  QTFF,
  Quality,
  StreamTarget,
  WEBM,
  WebMOutputFormat,
  type ConversionVideoOptions,
  type InputFormat,
  type InputVideoTrack,
  type OutputFormat,
} from 'mediabunny';
import { ChunkFile } from '../../lib/chunk-file';
import { checkRange } from '../../lib/timecode';
import { codecOrder, MIME, TrimError, type Container, type ExactSupport, type Mode } from './logic';

/** WebM before Matroska: WebM is the stricter subset, so it must be recognised first. */
const FORMATS: readonly [InputFormat, Container][] = [
  [MP4, 'mp4'],
  [QTFF, 'mov'],
  [WEBM, 'webm'],
  [MATROSKA, 'mkv'],
];

const outputFormat: Record<Container, () => OutputFormat> = {
  mp4: () => new Mp4OutputFormat(),
  mov: () => new MovOutputFormat(),
  webm: () => new WebMOutputFormat(),
  mkv: () => new MkvOutputFormat(),
};

/** The open file, kept between calls for the same input (probe, then keyframe lookups, then trim). */
let open: { key: string; input: Input } | null = null;

function inputFor(key: string, file: Blob): Input {
  if (open?.key !== key) {
    open?.input.dispose();
    open = { key, input: new Input({ source: new BlobSource(file), formats: FORMATS.map(([f]) => f) }) };
  }
  return open.input;
}

/** Runs a read, turning Mediabunny's "can't parse this" errors into one code the page can explain. */
async function reading<T>(read: () => Promise<T>): Promise<T> {
  try {
    return await read();
  } catch (err) {
    if (err instanceof TrimError) throw err;
    throw new TrimError('unreadable');
  }
}

async function openVideo(key: string, file: Blob) {
  const input = inputFor(key, file);
  return reading(async () => {
    const format = await input.getFormat();
    const container = FORMATS.find(([f]) => f === format)?.[1];
    const video = await input.getPrimaryVideoTrack();
    if (!container) throw new TrimError('unreadable');
    if (!video) throw new TrimError('noVideo');
    return { input, container, video, duration: await input.computeDuration() };
  });
}

/** The first codec this browser can re-encode the video to, for this container. */
async function exactCodec(video: InputVideoTrack, container: Container) {
  const order = codecOrder(await video.getCodec(), outputFormat[container]().getSupportedVideoCodecs());
  return getFirstEncodableVideoCodec(order, { width: await video.getDisplayWidth(), height: await video.getDisplayHeight() });
}

async function exactSupport(video: InputVideoTrack, container: Container): Promise<ExactSupport> {
  if (typeof VideoEncoder === 'undefined' || typeof VideoDecoder === 'undefined') return 'noWebCodecs';
  if (!(await video.canDecode())) return 'noDecoder';
  return (await exactCodec(video, container)) ? 'ok' : 'noEncoder';
}

export interface Probe {
  readonly container: Container;
  /** Seconds, to the end of the last track. */
  readonly duration: number;
  readonly exact: ExactSupport;
}

export async function probe(key: string, file: Blob): Promise<Probe> {
  const { container, video, duration } = await openVideo(key, file);
  return { container, duration, exact: await exactSupport(video, container) };
}

/** The time of the keyframe at or before `at` (where a fast cut starting at `at` really starts). */
export async function keyframeAt(key: string, file: Blob, at: number): Promise<number> {
  const { video } = await openVideo(key, file);
  return reading(async () => {
    const sink = new EncodedPacketSink(video);
    const packet = (await sink.getKeyPacket(at, { verifyKeyPackets: true })) ?? (await sink.getFirstKeyPacket({ verifyKeyPackets: true }));
    return packet?.timestamp ?? 0;
  });
}

export interface TrimArgs {
  readonly key: string;
  readonly file: Blob;
  readonly start: number;
  readonly end: number;
  readonly mode: Mode;
}

export interface Trimmed {
  readonly blob: Blob;
  readonly container: Container;
  /** Where the clip really starts and ends in the original (a fast cut starts at a keyframe). */
  readonly start: number;
  readonly end: number;
}

async function videoOptions(video: InputVideoTrack, container: Container, mode: Mode): Promise<ConversionVideoOptions> {
  if (mode === 'fast') return {};
  const codec = (await exactSupport(video, container)) === 'ok' ? await exactCodec(video, container) : null;
  if (!codec) throw new TrimError('encode');
  return { forceTranscode: true, codec, quality: new Quality('high') };
}

/** Checks the conversion keeps the picture, and the sound when there is some. */
function checkTracks(conversion: Conversion, hasAudio: boolean, mode: Mode) {
  const kept = new Set(conversion.utilizedTracks.map((t) => t.type));
  if (!kept.has('video')) throw new TrimError(mode === 'fast' ? 'copy' : 'encode');
  if (hasAudio && !kept.has('audio')) throw new TrimError('audio');
}

export async function trim(args: TrimArgs, onProgress: (fraction: number) => void): Promise<Trimmed> {
  const { input, container, video, duration } = await openVideo(args.key, args.file);
  const problem = checkRange(args.start, args.end, duration);
  if (problem) throw new TrimError(problem);
  const start = args.mode === 'fast' ? await keyframeAt(args.key, args.file, args.start) : args.start;
  const end = Math.min(args.end, duration);
  const out = new ChunkFile();
  const writable = new WritableStream<{ data: Uint8Array; position: number }>({ write: (c) => out.write(c.data, c.position) });
  const conversion = await Conversion.init({
    input,
    output: new Output({ format: outputFormat[container](), target: new StreamTarget(writable, { chunked: true }) }),
    trim: { start, end },
    video: await videoOptions(video, container, args.mode),
    // Fast: copy or fail, never a silent re-encode. Exact: the picture is re-encoded; the sound is
    // copied, packets wholly inside the range only, so nothing before the first frame is kept.
    copy: args.mode === 'fast' ? { mode: 'forced' } : { boundaryPolicy: 'shrink' },
    showWarnings: false,
  });
  checkTracks(conversion, (await input.getPrimaryAudioTrack()) !== null, args.mode);
  conversion.onProgress = (p) => onProgress(p);
  // A copy that fails part-way met damaged data; a re-encode that fails met the browser's codecs.
  // Running out of memory stays a RangeError, which the page explains on its own.
  await conversion.execute().catch((err: unknown) => {
    throw err instanceof RangeError ? err : new TrimError(args.mode === 'fast' ? 'unreadable' : 'encode');
  });
  return { blob: out.toBlob(MIME[container]), container, start, end };
}
