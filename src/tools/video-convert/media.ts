/**
 * The Mediabunny side of the video converter. Runs in the worker (and in Node for the tests); never
 * on the page. The input is read a piece at a time through a BlobSource, so a large file is never
 * loaded whole; the result is written into a ChunkFile.
 */
import {
  AttachedFile,
  BlobSource,
  canEncodeAudio,
  canEncodeVideo,
  Conversion,
  EncodedPacketSink,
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
  type ConversionAudioOptions,
  type ConversionVideoOptions,
  type InputAudioTrack,
  type InputFormat,
  type InputVideoTrack,
  type MetadataTags,
  type OutputFormat,
} from 'mediabunny';
import { ChunkFile, chunkWriter } from '../../lib/chunk-file';
import { findExtras, type Extras } from './extras';
import { AUDIO_CODECS, ConvertError, even, isCommonAvc, MIME, soundShape, VIDEO_CODECS, type AudioInfo, type Container, type Probe, type Track, type VideoInfo } from './logic';
import { MAX_SHIFT, type Plan, type TrackPlan } from './plan';

/** In the order they are recognised: WebM before Matroska, whose stricter subset it is. */
const READ: ReadonlyMap<InputFormat, Container> = new Map<InputFormat, Container>([
  [MP4, 'mp4'],
  [QTFF, 'mov'],
  [WEBM, 'webm'],
  [MATROSKA, 'mkv'],
]);

const WRITE: Record<Container, new () => OutputFormat> = { mp4: Mp4OutputFormat, mov: MovOutputFormat, webm: WebMOutputFormat, mkv: MkvOutputFormat };

/** The video in use; kept so converting it doesn't read its headers again. */
const opened = new Map<string, Input>();

function inputOf(key: string, file: Blob): Input {
  const known = opened.get(key);
  if (known) return known;
  for (const old of opened.values()) old.dispose();
  opened.clear();
  const input = new Input({ source: new BlobSource(file), formats: [...READ.keys()] });
  opened.set(key, input);
  return input;
}

async function audioInfo(track: InputAudioTrack): Promise<AudioInfo> {
  const shape = { channels: await track.getNumberOfChannels(), sampleRate: await track.getSampleRate() };
  const decode = await track.canDecode();
  const can = await Promise.all(AUDIO_CODECS.map((c) => decode && canEncodeAudio(c, { ...soundShape(shape, c), quality: new Quality({ bitrate: 96_000 }) })));
  return {
    type: 'audio',
    id: track.id,
    codec: await track.getCodec(),
    ...shape,
    bitrate: (await track.computePacketStats(200)).averageBitrate,
    decode,
    encode: AUDIO_CODECS.filter((_, i) => can[i]),
  };
}

/** How long before its start (0, or where the file's first track starts) the picture's data begins: copying can only start at a keyframe. */
async function hiddenStart(track: InputVideoTrack, start: number): Promise<number> {
  const key = await new EncodedPacketSink(track).getKeyPacket(start, { verifyKeyPackets: true });
  return key ? Math.max(0, start - key.timestamp) : 0;
}

async function videoInfo(track: InputVideoTrack, start: number): Promise<VideoInfo> {
  const size = { width: even(await track.getDisplayWidth()), height: even(await track.getDisplayHeight()) };
  const stats = await track.computePacketStats(120);
  const decode = await track.canDecode();
  const can = await Promise.all(VIDEO_CODECS.map((c) => decode && canEncodeVideo(c, { ...size, quality: new Quality({ bitrate: 1_000_000 }) })));
  const codec = await track.getCodec();
  return {
    type: 'video',
    id: track.id,
    codec,
    width: await track.getDisplayWidth(),
    height: await track.getDisplayHeight(),
    frameRate: Math.min(120, Math.max(1, stats.averagePacketRate)),
    bitrate: stats.averageBitrate,
    common: isCommonAvc(await track.getCodecParameterString()),
    turned: (await track.getRotation()) !== 0 || (await track.getFlip()),
    hidden: codec ? await hiddenStart(track, start) : 0,
    hdr: await track.hasHighDynamicRange(),
    transparent: await track.canBeTransparent(),
    decode,
    encode: VIDEO_CODECS.filter((_, i) => can[i]),
  };
}

async function extrasOf(input: Input, file: Blob, container: Container): Promise<Extras> {
  const found = await findExtras(file, container === 'mkv' || container === 'webm');
  const { raw = {} } = await input.getMetadataTags();
  return { ...found, attachments: Object.values(raw).some((x) => x instanceof AttachedFile && !x.mimeType?.startsWith('image/')) };
}

/** The main picture's bitrate, from the size of the whole file: its first seconds (often a title on black) say little. */
function mainRate(bytes: number, duration: number, others: readonly Track[]): number {
  const total = (bytes * 8) / duration;
  return Math.max(total * 0.1, total - others.reduce((sum, t) => sum + t.bitrate, 0));
}

async function allTracks(input: Input): Promise<Track[]> {
  const start = Math.max(0, await input.getFirstTimestamp());
  const tracks: Track[] = [];
  for (const t of await input.getTracks()) {
    if (t.isVideoTrack()) tracks.push(await videoInfo(t, start));
    else if (t.isAudioTrack()) tracks.push(await audioInfo(t));
  }
  return tracks;
}

async function read(input: Input, file: Blob): Promise<Probe> {
  const container = READ.get(await input.getFormat())!;
  const main = await input.getPrimaryVideoTrack();
  if (!main) throw new ConvertError('noVideo');
  const duration = await input.computeDuration();
  const tracks = await allTracks(input);
  const others = tracks.filter((t) => t.id !== main.id);
  const video = { ...(tracks.find((t) => t.id === main.id) as VideoInfo), bitrate: mainRate(file.size, duration, others) };
  // The rest divides by these; a video without them has no pictures to convert.
  if (!(duration > 0 && video.width > 0 && video.height > 0)) throw new ConvertError('unreadable');
  return {
    container,
    bytes: file.size,
    duration,
    webCodecs: typeof VideoEncoder !== 'undefined' && typeof VideoDecoder !== 'undefined',
    video,
    tracks: tracks.map((t) => (t.id === video.id ? video : t)),
    extras: await extrasOf(input, file, container),
  };
}

/** Mediabunny's "can't parse this" errors all mean the same to the page. */
export function probe(key: string, file: Blob): Promise<Probe> {
  return read(inputOf(key, file), file).catch((err: unknown) => {
    throw err instanceof ConvertError ? err : new ConvertError('unreadable');
  });
}

export interface ConvertArgs {
  readonly key: string;
  readonly file: Blob;
  readonly probe: Probe;
  readonly plan: Plan;
}

function videoOptions(t: VideoInfo, plan: TrackPlan): ConversionVideoOptions {
  if (plan.action === 'drop') return { discard: true };
  // Copied as it is, transparent parts included (MP4 and MOV leave them out).
  if (plan.action === 'copy') return { alpha: 'keep' };
  return { forceTranscode: true, codec: plan.codec as NonNullable<ConversionVideoOptions['codec']>, width: even(t.width), height: even(t.height), fit: 'fill', quality: new Quality({ bitrate: plan.bitrate }) };
}

function audioOptions(t: AudioInfo, plan: TrackPlan): ConversionAudioOptions {
  if (plan.action === 'drop') return { discard: true };
  if (plan.action === 'copy') return {};
  const codec = plan.codec as AudioInfo['encode'][number];
  return { forceTranscode: true, codec, ...soundShape(t, codec), ...(codec !== 'pcm-s16' && { quality: new Quality({ bitrate: plan.bitrate }) }) };
}

/** The title and other tags, and when it was filmed (which Mediabunny leaves out by default). */
async function tagsOf(input: Input): Promise<MetadataTags> {
  const { creationTime, ...tags } = await input.getMetadataTags();
  // MP4 and MOV can't store early dates, which are nonsense in a video anyway.
  return creationTime && creationTime.getTime() > 0 ? { ...tags, creationTime } : tags;
}

async function run({ key, file, probe: p, plan }: ConvertArgs, onProgress: (fraction: number) => void): Promise<Blob> {
  const input = inputOf(key, file);
  const out = new ChunkFile();
  const of = (id: number) => ({ info: p.tracks.find((t) => t.id === id)!, plan: plan.tracks.find((t) => t.id === id)! });
  const conversion = await Conversion.init({
    input,
    output: new Output({ format: new WRITE[plan.container](), target: new StreamTarget(chunkWriter(out), { chunked: true }) }),
    tracks: 'all',
    video: (track) => videoOptions(of(track.id).info as VideoInfo, of(track.id).plan),
    audio: (track) => audioOptions(of(track.id).info as AudioInfo, of(track.id).plan),
    // Nothing to re-encode: copy or fail, never a silent re-encode.
    copy: { mode: plan.tracks.some((t) => t.action === 'encode') ? 'preferred' : 'forced', shiftTolerance: MAX_SHIFT },
    tags: await tagsOf(input),
    showWarnings: false,
  });
  // Never lose a track silently: everything the page said would be kept has to be there.
  if (conversion.utilizedTracks.length !== plan.tracks.filter((t) => t.action !== 'drop').length) throw new ConvertError('encode');
  conversion.onProgress = (f) => onProgress(f);
  await conversion.execute();
  return out.toBlob(MIME[plan.container]);
}

/** A copy that fails met damaged data; a re-encode that fails, most likely the browser's codecs. */
export function convert(args: ConvertArgs, onProgress: (fraction: number) => void): Promise<Blob> {
  return run(args, onProgress).catch((err: unknown) => {
    // Running out of memory stays a RangeError, which the page explains on its own.
    if (err instanceof RangeError || err instanceof ConvertError) throw err;
    throw new ConvertError(args.plan.tracks.some((t) => t.action === 'encode') ? 'encode' : 'unreadable');
  });
}
