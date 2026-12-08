/**
 * The Mediabunny side of the audio extractor. Runs in the worker (and in Node for the tests); never
 * on the page. The input is read a piece at a time through a BlobSource, so a large file is never
 * loaded whole; the audio is written into a ChunkFile. The MP3 encoder (LAME) is imported only when
 * an MP3 is asked for and this browser can't encode one itself.
 */
import {
  BlobSource,
  canEncodeAudio,
  Conversion,
  FlacOutputFormat,
  Input,
  MATROSKA,
  MkvOutputFormat,
  MP4,
  Mp3OutputFormat,
  Mp4OutputFormat,
  OggOutputFormat,
  Output,
  QTFF,
  Quality,
  StreamTarget,
  WavOutputFormat,
  WEBM,
  type ConversionAudioOptions,
  type InputAudioTrack,
  type InputFormat,
  type OutputFormat,
} from 'mediabunny';
import { ChunkFile, chunkWriter } from '../../lib/chunk-file';
import { copyKind, ENCODE, ExtractError, isLossy, kindFor, MIME, OPUS_RATE, type Bitrate, type Kind, type Probe, type Target, type TrackInfo } from './logic';

/** WebM before Matroska: WebM is the stricter subset, so it must be recognised first. */
const FORMATS: readonly InputFormat[] = [MP4, QTFF, WEBM, MATROSKA];

const outputFormat: Record<Kind, () => OutputFormat> = {
  m4a: () => new Mp4OutputFormat(),
  mp3: () => new Mp3OutputFormat(),
  opus: () => new OggOutputFormat(),
  ogg: () => new OggOutputFormat(),
  flac: () => new FlacOutputFormat(),
  wav: () => new WavOutputFormat(),
  mka: () => new MkvOutputFormat(),
};

/** The file being worked on, kept between calls (probe, then extract) so it is opened once. */
const current: { key?: string; input?: Input } = {};

function inputFor(key: string, file: Blob): Input {
  if (current.input && current.key === key) return current.input;
  current.input?.dispose();
  current.key = key;
  current.input = new Input({ source: new BlobSource(file), formats: [...FORMATS] });
  return current.input;
}

/** Mediabunny's "can't parse this" errors all mean the same to the page; ours pass through. */
async function reading<T>(read: () => Promise<T>): Promise<T> {
  return read().catch((err: unknown) => {
    throw err instanceof ExtractError ? err : new ExtractError('unreadable');
  });
}

async function audioTracks(key: string, file: Blob) {
  const input = inputFor(key, file);
  return reading(async () => {
    await input.getFormat();
    const tracks = await input.getAudioTracks();
    if (!tracks.length) throw new ExtractError('noAudio');
    return { input, tracks };
  });
}

const holds = (kind: Kind) => outputFormat[kind]().getSupportedAudioCodecs();

async function describe(track: InputAudioTrack): Promise<TrackInfo> {
  const codec = await track.getCodec();
  const language = await track.getLanguageCode();
  return {
    number: track.number,
    codec,
    channels: await track.getNumberOfChannels(),
    sampleRate: await track.getSampleRate(),
    duration: await track.computeDuration(),
    language: language === 'und' ? null : language,
    copy: copyKind(codec, holds),
    decode: await track.canDecode(),
  };
}

export async function probe(key: string, file: Blob): Promise<Probe> {
  const { tracks } = await audioTracks(key, file);
  return reading(async () => ({
    tracks: await Promise.all(tracks.map(describe)),
    encoders: { aac: await canEncodeAudio('aac'), opus: await canEncodeAudio('opus') },
  }));
}

export interface ExtractArgs {
  readonly key: string;
  readonly file: Blob;
  /** The 1-based number of the audio track to take. */
  readonly track: number;
  readonly target: Target;
  /** kbps; used by MP3, AAC and Opus. */
  readonly bitrate: Bitrate;
}

export interface Extracted {
  readonly blob: Blob;
  readonly kind: Kind;
  readonly codec: string;
}

let lameLoaded = false;

/**
 * Adds the LAME MP3 encoder (its own chunk: an MPL-2.0 wrapper around LGPL LAME). It is used even
 * where the browser has an MP3 encoder of its own, so the result and its bitrate are the same
 * everywhere (Safari's cuts the end off).
 */
async function ensureMp3Encoder() {
  if (lameLoaded) return;
  (await import('@mediabunny/mp3-encoder')).registerMp3Encoder();
  lameLoaded = true;
}

function audioOptions(track: InputAudioTrack, args: ExtractArgs): ConversionAudioOptions {
  if (track.number !== args.track) return { discard: true };
  if (args.target === 'copy') return {};
  const quality = isLossy(args.target) ? { quality: new Quality({ bitrate: args.bitrate * 1000, bitrateMode: 'constant' }) } : {};
  // Opus works at 48 kHz inside; browsers' encoders only accept it there reliably, so the sound is resampled.
  const rate = args.target === 'opus' ? { sampleRate: OPUS_RATE } : {};
  return { forceTranscode: true, codec: ENCODE[args.target].codec, ...quality, ...rate };
}

export async function extract(args: ExtractArgs, onProgress: (fraction: number) => void): Promise<Extracted> {
  const { input, tracks } = await audioTracks(args.key, args.file);
  const chosen = tracks.find((t) => t.number === args.track);
  if (!chosen) throw new ExtractError('unreadable');
  const info = await reading(() => describe(chosen));
  const kind = kindFor(args.target, info);
  if (!kind) throw new ExtractError('copy');
  if (args.target === 'mp3') await ensureMp3Encoder();
  const out = new ChunkFile();
  const conversion = await Conversion.init({
    input,
    output: new Output({ format: outputFormat[kind](), target: new StreamTarget(chunkWriter(out), { chunked: true }) }),
    video: { discard: true },
    audio: (track) => audioOptions(track, args),
    // Copy or fail, never a silent re-encode. Alone in the file, the sound can start at any time.
    copy: args.target === 'copy' ? { mode: 'forced', shiftTolerance: Infinity } : false,
    showWarnings: false,
  });
  if (!conversion.utilizedTracks.some((t) => t.type === 'audio')) throw new ExtractError(args.target === 'copy' ? 'copy' : 'encode');
  conversion.onProgress = (p) => onProgress(p);
  // A copy that fails part-way met damaged data; a re-encode that fails met the browser's codecs.
  // Running out of memory stays a RangeError, which the page explains on its own.
  await conversion.execute().catch((err: unknown) => {
    throw err instanceof RangeError ? err : new ExtractError(args.target === 'copy' ? 'unreadable' : 'encode');
  });
  return { blob: out.toBlob(MIME[kind]), kind, codec: args.target === 'copy' ? (info.codec ?? '') : ENCODE[args.target].codec };
}
