/**
 * The Mediabunny side of the video compressor. Runs in the worker (and in Node for the tests);
 * never on the page. The input is read a piece at a time through a BlobSource, so a large file is
 * never loaded whole; the result is written into a ChunkFile.
 */
import {
  BlobSource,
  canEncodeAudio,
  canEncodeVideo,
  Conversion,
  Input,
  MATROSKA,
  MP4,
  Mp4OutputFormat,
  Output,
  QTFF,
  Quality,
  StreamTarget,
  WEBM,
  WebMOutputFormat,
  type ConversionAudioOptions,
  type InputAudioTrack,
} from 'mediabunny';
import { ChunkFile, chunkWriter } from '../../lib/chunk-file';
import { CAPS, capsFor, CompressError, MIME, scaled, type AudioCodec, type AudioInfo, type Cap, type Probe, type Size, type VideoCodec } from './logic';
import { nextRate, type Attempt, type AudioPlan, type Plan } from './plan';

const VIDEO_CODECS: readonly VideoCodec[] = ['avc', 'vp9', 'vp8', 'av1'];
const AUDIO_CODECS: readonly AudioCodec[] = ['aac', 'opus'];

/** The last file opened: probing and compressing the same one in this worker reads its headers once. */
let last: { readonly key: string; readonly input: Input } | undefined;

function openInput(key: string, file: Blob): Input {
  if (last?.key === key) return last.input;
  last?.input.dispose();
  // WebM before Matroska: WebM is the stricter subset, so it must be recognised first.
  last = { key, input: new Input({ source: new BlobSource(file), formats: [MP4, QTFF, WEBM, MATROSKA] }) };
  return last.input;
}

/** Re-encoded sound is stereo at most, at a rate the codec's encoders accept. */
async function soundShape(track: InputAudioTrack, codec: AudioCodec) {
  const rate = await track.getSampleRate();
  return { numberOfChannels: Math.min(2, await track.getNumberOfChannels()), sampleRate: codec === 'aac' && rate === 44_100 ? rate : 48_000 };
}

async function audioInfo(track: InputAudioTrack | null): Promise<AudioInfo | null> {
  if (!track) return null;
  const encode: AudioCodec[] = [];
  const decode = await track.canDecode();
  for (const codec of decode ? AUDIO_CODECS : []) {
    if (await canEncodeAudio(codec, { ...(await soundShape(track, codec)), quality: new Quality({ bitrate: 96_000 }) })) encode.push(codec);
  }
  return { codec: await track.getCodec(), channels: await track.getNumberOfChannels(), bitrate: (await track.computePacketStats(200)).averageBitrate, encode };
}

async function encodable(size: Size): Promise<VideoCodec[]> {
  const can = await Promise.all(VIDEO_CODECS.map((c) => canEncodeVideo(c, { ...size, quality: new Quality({ bitrate: 1_000_000 }) })));
  return VIDEO_CODECS.filter((_, i) => can[i]);
}

/** What can be encoded at each size this picture can be given. */
async function encodableSizes(size: Size) {
  const caps = capsFor(size);
  const lists = await Promise.all(CAPS.map((cap) => (caps.includes(cap) ? encodable(scaled(size, cap)) : [])));
  return Object.fromEntries(CAPS.map((cap, i) => [cap, lists[i]])) as Record<Cap, VideoCodec[]>;
}

async function read(input: Input, bytes: number): Promise<Probe> {
  const video = await input.getPrimaryVideoTrack();
  if (!video) throw new CompressError('noVideo');
  const duration = await input.computeDuration();
  // The rest divides by these; a video without them has no pictures to compress.
  const size = { width: await video.getDisplayWidth(), height: await video.getDisplayHeight() };
  if (!(duration > 0 && size.width > 0 && size.height > 0)) throw new CompressError('unreadable');
  return {
    ...size,
    bytes,
    duration,
    codec: await video.getCodec(),
    frameRate: Math.min(120, Math.max(1, (await video.computePacketStats(120)).averagePacketRate)),
    audio: await audioInfo(await input.getPrimaryAudioTrack()),
    webCodecs: typeof VideoEncoder !== 'undefined' && typeof VideoDecoder !== 'undefined',
    decode: await video.canDecode(),
    encode: await encodableSizes(size),
  };
}

/** Mediabunny's "can't parse this" errors all mean the same to the page. */
export function probe(key: string, file: Blob): Promise<Probe> {
  return read(openInput(key, file), file.size).catch((err: unknown) => {
    throw err instanceof CompressError ? err : new CompressError('unreadable');
  });
}

async function audioOptions(track: InputAudioTrack, plan: AudioPlan): Promise<ConversionAudioOptions> {
  if (plan.mode === 'none') return { discard: true };
  if (plan.mode === 'copy') return {};
  return { forceTranscode: true, codec: plan.codec, quality: new Quality({ bitrate: plan.bitrate }), ...(await soundShape(track, plan.codec)) };
}

/** One go at the whole video, at the given picture bitrate. */
async function encodeAt(input: Input, plan: Plan, o: { bitrate: number; onProgress: (fraction: number) => void }): Promise<Blob> {
  const out = new ChunkFile();
  const conversion = await Conversion.init({
    input,
    output: new Output({ format: plan.container === 'mp4' ? new Mp4OutputFormat() : new WebMOutputFormat(), target: new StreamTarget(chunkWriter(out), { chunked: true }) }),
    tracks: 'primary',
    video: { forceTranscode: true, codec: plan.codec, width: plan.width, height: plan.height, fit: 'fill', quality: new Quality({ bitrate: o.bitrate }) },
    audio: (track) => audioOptions(track, plan.audio),
    showWarnings: false,
  });
  const kept = conversion.utilizedTracks.map((t) => t.type);
  // Never lose the picture or the sound silently.
  if (!kept.includes('video') || kept.includes('audio') !== (plan.audio.mode !== 'none')) throw new CompressError('encode');
  conversion.onProgress = (p) => o.onProgress(p);
  await conversion.execute();
  return out.toBlob(MIME[plan.container]);
}

export interface CompressArgs {
  readonly key: string;
  readonly file: Blob;
  readonly probe: Probe;
  readonly plan: Plan;
}

/** Encodes as planned, and again at a corrected bitrate while the result is too large. Gives the smallest. */
async function run({ key, file, probe: p, plan }: CompressArgs, onProgress: (fraction: number) => void): Promise<Blob> {
  const input = openInput(key, file);
  const tries: Attempt[] = [];
  let best: Blob | null = null;
  for (let bitrate: number | null = plan.bitrate; bitrate; bitrate = nextRate(plan, p, tries)) {
    const blob = await encodeAt(input, plan, { bitrate, onProgress });
    tries.push({ bitrate, bytes: blob.size });
    if (!best || blob.size < best.size) best = blob;
  }
  return best!;
}

export async function compress(args: CompressArgs, onProgress: (fraction: number) => void): Promise<Blob> {
  const blob = await run(args, onProgress).catch((err: unknown) => {
    // Running out of memory stays a RangeError, which the page explains on its own.
    throw err instanceof RangeError || err instanceof CompressError ? err : new CompressError('encode');
  });
  if (blob.size >= args.file.size) throw new CompressError('notSmaller', { bytes: blob.size });
  return blob;
}
