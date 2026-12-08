/**
 * The Mediabunny side of the audio converter. Runs in the worker (and in Node for the tests); never
 * on the page. Files are read a piece at a time through a BlobSource, so a large one is never loaded
 * whole; the result is written into a ChunkFile. The MP3 encoder (LAME) and the FLAC encoder
 * (libFLAC) are each a file of their own, imported only when their format has to be encoded.
 */
import {
  ADTS,
  BlobSource,
  canEncodeAudio,
  Conversion,
  FLAC,
  FlacOutputFormat,
  Input,
  MATROSKA,
  MP3,
  MP4,
  Mp3OutputFormat,
  Mp4OutputFormat,
  OGG,
  OggOutputFormat,
  Output,
  QTFF,
  Quality,
  StreamTarget,
  WAVE,
  WavOutputFormat,
  WEBM,
  type ConversionAudioOptions,
  type InputAudioTrack,
  type InputFormat,
  type MetadataTags,
  type OutputFormat,
} from 'mediabunny';
import { ChunkFile, chunkWriter } from '../../lib/chunk-file';
import {
  BITRATES,
  ConvertError,
  OUTPUT,
  pcmBits,
  planFor,
  soundShape,
  type Container,
  type Encode,
  type Info,
  type Plan,
  type Settings,
  type Target,
} from './logic';

/** In the order they are recognised: WebM before Matroska, whose stricter subset it is; MP3 and AAC, which have no signature, last. */
const READ: ReadonlyMap<InputFormat, Container> = new Map<InputFormat, Container>([
  [MP4, 'M4A'],
  [QTFF, 'MOV'],
  [WEBM, 'WebM'],
  [MATROSKA, 'MKV'],
  [WAVE, 'WAV'],
  [OGG, 'Ogg'],
  [FLAC, 'FLAC'],
  [MP3, 'MP3'],
  [ADTS, 'AAC'],
]);

const WRITE: Record<Target, () => OutputFormat> = {
  mp3: () => new Mp3OutputFormat(),
  // ID3 rather than WAV's own tags, which hold no cover and only Western European letters.
  wav: () => new WavOutputFormat({ metadataFormat: 'id3' }),
  flac: () => new FlacOutputFormat(),
  opus: () => new OggOutputFormat(),
  aac: () => new Mp4OutputFormat(),
};

const qualityOf = (kbps: number) => new Quality({ bitrate: kbps * 1000, bitrateMode: 'constant' });

/** The highest bitrate on offer that this browser encodes the sound at (some stop at 192), or 0. */
async function bestBitrate(codec: 'aac' | 'opus', sound: Pick<Info, 'channels' | 'sampleRate'>): Promise<number> {
  const { channels, sampleRate } = soundShape(sound, codec);
  for (const kbps of BITRATES.toReversed())
    if (await canEncodeAudio(codec, { numberOfChannels: channels, sampleRate, quality: qualityOf(kbps) })) return kbps;
  return 0;
}

/** Bits per sample: in FLAC, five bits that straddle two bytes of its STREAMINFO block, 12 bytes into it. */
async function bitsOf(track: InputAudioTrack, codec: string | null): Promise<number> {
  if (codec !== 'flac') return pcmBits(codec);
  const description = (await track.getDecoderConfig())?.description;
  if (!description) return 16;
  const b = ArrayBuffer.isView(description)
    ? new Uint8Array(description.buffer, description.byteOffset, description.byteLength)
    : new Uint8Array(description);
  // "fLaC" and the block's header come first.
  const at = 8 + 12;
  return b.length > at + 1 ? (((b[at]! & 1) << 4) | (b[at + 1]! >> 4)) + 1 : 16;
}

const imageBytes = (tags: MetadataTags) => (tags.images ?? []).reduce((sum, i) => sum + i.data.length, 0);

/** kbps: from the size of a file that is all sound, otherwise from a sample of the track. */
async function bitrateOf(track: InputAudioTrack, soundBytes: number | null): Promise<number> {
  const bits =
    soundBytes === null ? (await track.computePacketStats(500)).averageBitrate : (soundBytes * 8) / (await track.computeDuration());
  return Math.max(1, Math.round(bits / 1000));
}

/** The picked track (the file's main one) and everything the page needs to know. */
async function open(input: Input, file: Blob) {
  const format = READ.get(await input.getFormat()) ?? 'MP3';
  const track = await input.getPrimaryAudioTrack();
  if (!track) throw new ConvertError('noAudio');
  const tracks = await input.getTracks();
  const tags = await input.getMetadataTags();
  const codec = await track.getCodec();
  const sound = { channels: await track.getNumberOfChannels(), sampleRate: await track.getSampleRate() };
  const duration = await track.computeDuration();
  if (!(duration > 0)) throw new ConvertError('unreadable');
  const video = tracks.some((t) => t.isVideoTrack());
  const info: Info = {
    container: format === 'M4A' && video ? 'MP4' : format,
    codec,
    ...sound,
    bits: await bitsOf(track, codec),
    duration,
    bitrate: await bitrateOf(track, tracks.length === 1 ? file.size - imageBytes(tags) : null),
    tracks: tracks.length,
    video,
    tags: Object.keys(tags).some((key) => key !== 'raw' && key !== 'creationTime'),
    decode: codec !== null && (await track.canDecode()),
    encode: { aac: await bestBitrate('aac', sound), opus: await bestBitrate('opus', sound) },
  };
  return { track, info };
}

/** Opens the file for `use`. Mediabunny's "can't parse this" errors all mean the same to the page; ours pass through. */
async function withFile<T>(file: Blob, use: (input: Input, opened: Awaited<ReturnType<typeof open>>) => Promise<T>): Promise<T> {
  const input = new Input({ source: new BlobSource(file), formats: [...READ.keys()] });
  try {
    const opened = await open(input, file).catch((err: unknown) => {
      throw err instanceof ConvertError ? err : new ConvertError('unreadable');
    });
    return await use(input, opened);
  } finally {
    input.dispose();
  }
}

export function probe(file: Blob): Promise<Info> {
  return withFile(file, async (_input, { info }) => info);
}

export interface ConvertArgs {
  readonly file: Blob;
  readonly settings: Settings;
}

export interface Converted {
  readonly blob: Blob;
  readonly info: Info;
  readonly plan: Plan;
}

const loaded = new Set<string>();

/**
 * Adds the encoder a format needs. LAME (an MPL-2.0 wrapper around LGPL code, so a chunk of its
 * own) is used even where the browser has an MP3 encoder, so the result is the same everywhere. No
 * browser has a FLAC encoder.
 */
async function loadEncoder(codec: string) {
  if (loaded.has(codec)) return;
  if (codec === 'mp3') (await import('@mediabunny/mp3-encoder')).registerMp3Encoder();
  if (codec === 'flac') (await import('@mediabunny/flac-encoder')).registerFlacEncoder();
  loaded.add(codec);
}

function encodeOptions(plan: Encode, info: Info): ConversionAudioOptions {
  return {
    forceTranscode: true,
    codec: plan.codec,
    numberOfChannels: plan.channels,
    sampleRate: plan.sampleRate,
    ...(plan.bitrate !== null && { quality: qualityOf(plan.bitrate) }),
    // The encoder picks 16 or 24 bits from this. Decoders often hand out 32, whatever the file had.
    ...(plan.codec === 'flac' && { sampleFormat: info.bits <= 16 ? 's16' : 's32' }),
  };
}

/** M4A only holds a front cover in a type it knows by its proper name; many MP3s leave the kind open or write "image/jpg". */
export function tidyTags(tags: MetadataTags): MetadataTags {
  if (!tags.images?.length) return tags;
  const front = Math.max(
    0,
    tags.images.findIndex((i) => i.kind === 'coverFront'),
  );
  return {
    ...tags,
    images: tags.images.map((i, n) => ({
      ...i,
      kind: n === front ? 'coverFront' : i.kind,
      mimeType: i.mimeType === 'image/jpg' ? 'image/jpeg' : i.mimeType,
    })),
  };
}

interface Job {
  readonly input: Input;
  readonly track: InputAudioTrack;
  readonly info: Info;
  readonly plan: Plan;
  readonly target: Target;
}

async function write({ input, track, info, plan, target }: Job, onProgress: (fraction: number) => void): Promise<Blob> {
  const encode = plan.action === 'encode' ? plan : null;
  if (encode) await loadEncoder(encode.codec);
  const out = new ChunkFile();
  const conversion = await Conversion.init({
    input,
    output: new Output({ format: WRITE[target](), target: new StreamTarget(chunkWriter(out), { chunked: true }) }),
    tracks: 'all',
    video: { discard: true },
    audio: (t) => (t.id === track.id ? (encode ? encodeOptions(encode, info) : {}) : { discard: true }),
    // Copy or fail, never a silent re-encode. Alone in the file, the sound can start at any time.
    copy: encode ? false : { mode: 'forced', shiftTolerance: Infinity },
    tags: tidyTags,
    showWarnings: false,
  });
  if (!conversion.utilizedTracks.length) throw new ConvertError('failed');
  conversion.onProgress = (f) => onProgress(f);
  await conversion.execute();
  return out.toBlob(OUTPUT[target].mime);
}

export function convert({ file, settings }: ConvertArgs, onProgress: (fraction: number) => void): Promise<Converted> {
  const { target } = settings;
  return withFile(file, async (input, { track, info }) => {
    const plan = planFor(info, settings);
    if (plan.action === 'off') throw new ConvertError(plan.problem);
    if (plan.action === 'keep') return { blob: file.slice(0, file.size, OUTPUT[target].mime), info, plan };
    const blob = await write({ input, track, info, plan, target }, onProgress).catch((err: unknown) => {
      // Running out of memory stays a RangeError, which the page explains on its own.
      throw err instanceof RangeError || err instanceof ConvertError ? err : new ConvertError('failed');
    });
    return { blob, info, plan };
  });
}
