/** What the audio converter knows about a file, and what it will do with it. Everything that touches Mediabunny is in media.ts. */
import type { FileKind } from '../../lib/tool';
import { WorkerError } from '../../lib/worker-rpc';

/** The formats a file can be saved as. */
export const TARGETS = ['mp3', 'wav', 'flac', 'opus', 'aac'] as const;
export type Target = (typeof TARGETS)[number];

/** The file types that can be read, by what people call them. */
export type Container = 'MP3' | 'M4A' | 'MP4' | 'MOV' | 'WebM' | 'MKV' | 'WAV' | 'Ogg' | 'AAC' | 'FLAC';

/** How each format is written: its name, the file it makes, and the file types that already are one. */
export const OUTPUT: Record<Target, { name: string; ext: string; mime: FileKind; same: readonly Container[] }> = {
  mp3: { name: 'MP3', ext: 'mp3', mime: 'audio/mpeg', same: ['MP3'] },
  wav: { name: 'WAV', ext: 'wav', mime: 'audio/wav', same: ['WAV'] },
  flac: { name: 'FLAC', ext: 'flac', mime: 'audio/flac', same: ['FLAC'] },
  opus: { name: 'Opus', ext: 'opus', mime: 'audio/ogg', same: ['Ogg'] },
  aac: { name: 'AAC (M4A)', ext: 'm4a', mime: 'audio/mp4', same: ['M4A'] },
};

/** kbps. */
export const BITRATES = [128, 192, 256, 320] as const;
export type Bitrate = (typeof BITRATES)[number];

export interface Settings {
  readonly target: Target;
  readonly bitrate: Bitrate;
  /** Also re-encode files that already are the chosen format, when that makes them smaller. */
  readonly shrink: boolean;
}

export interface Info {
  readonly container: Container;
  /** Null: a codec Mediabunny doesn't know, or a copy-protected file. */
  readonly codec: string | null;
  readonly channels: number;
  readonly sampleRate: number;
  /** Bits per sample that matter; 16 for lossy sound, which has none of its own. */
  readonly bits: number;
  /** Seconds. */
  readonly duration: number;
  /** kbps. */
  readonly bitrate: number;
  /** How many tracks there are, pictures included. */
  readonly tracks: number;
  readonly video: boolean;
  /** Whether the file has a title, a cover picture or other tags. */
  readonly tags: boolean;
  /** Whether this browser can decode the sound. */
  readonly decode: boolean;
  /** The highest bitrate (kbps) this browser encodes this sound at; 0 when it can't. */
  readonly encode: { readonly aac: number; readonly opus: number };
}

/** Why a file can't be made into a format. */
export type Problem = 'unknown' | 'noDecoder' | 'noEncoder' | 'tooLong';
export type ErrorCode = Problem | 'unreadable' | 'noAudio' | 'failed';

export class ConvertError extends Error {
  override readonly name = 'ConvertError';
  constructor(readonly code: ErrorCode) {
    super(code);
  }
}

/** The error code of a failed worker call, or null when it isn't one of ours. */
export function errorCode(err: unknown): ErrorCode | null {
  return err instanceof WorkerError && err.name === 'ConvertError' ? ((err.code as ErrorCode | undefined) ?? null) : null;
}

export interface Encode {
  readonly action: 'encode';
  readonly codec: 'mp3' | 'aac' | 'opus' | 'flac' | WavCodec;
  readonly channels: number;
  readonly sampleRate: number;
  /** kbps; null for lossless formats. */
  readonly bitrate: number | null;
}

/**
 * keep: the file already is the chosen format, so it stays as it is. copy: its sound moves into a
 * new file without re-encoding. off: it can't be done here.
 */
export type Plan =
  { readonly action: 'keep' } | { readonly action: 'copy' } | Encode | { readonly action: 'off'; readonly problem: Problem };

const WAV_CODECS = ['pcm-u8', 'pcm-s16', 'pcm-s24', 'pcm-s32', 'pcm-f32', 'pcm-f64'] as const;
type WavCodec = (typeof WAV_CODECS)[number];

export const isLossyTarget = (target: Target) => target === 'mp3' || target === 'opus' || target === 'aac';

/** Whether the sound was compressed with loss, which no later format can undo. */
export function isLossyCodec(codec: string | null): boolean {
  return codec !== null && codec !== 'flac' && codec !== 'truehd' && !codec.startsWith('pcm');
}

const hasCodec = (codec: string | null, target: Target) =>
  target === 'wav' ? (WAV_CODECS as readonly (string | null)[]).includes(codec) : codec === target;

/** Bits per sample of uncompressed sound ("pcm-s24be" → 24); 16 for anything else. */
export function pcmBits(codec: string | null): number {
  return Number(/^pcm-[suf](\d+)/.exec(codec ?? '')?.[1] ?? 16);
}

/** The WAV flavour that loses nothing of this sound. */
function wavCodec({ codec, bits }: Info): WavCodec {
  if (codec?.startsWith('pcm-f')) return 'pcm-f32';
  if (bits <= 16) return 'pcm-s16';
  return bits <= 24 ? 'pcm-s24' : 'pcm-s32';
}

const MP3_RATES = [8000, 11_025, 12_000, 16_000, 22_050, 24_000, 32_000, 44_100, 48_000];
/** What the FLAC encoder accepts. */
const FLAC_RATES = [8000, 16_000, 22_050, 24_000, 32_000, 44_100, 48_000, 88_200, 96_000, 176_400, 192_000];

/** Whether a rate belongs to the 44.1 kHz family (22.05, 88.2…) rather than the 48 kHz one. */
const cdFamily = (rate: number) => rate % 11_025 === 0;

/** The sample rate itself where the format has it, otherwise the next one up; above them all, the highest of its family. */
function nearestRate(rate: number, rates: readonly number[]): number {
  return rates.find((r) => r >= rate) ?? rates.findLast((r) => cdFamily(r) === cdFamily(rate)) ?? rate;
}

function encodedRate(rate: number, target: Target): number {
  if (target === 'wav') return rate;
  if (target === 'mp3') return nearestRate(rate, MP3_RATES);
  if (target === 'flac') return nearestRate(rate, FLAC_RATES);
  // Browsers' encoders take these reliably; Opus works at 48 kHz inside.
  return target === 'aac' && rate === 44_100 ? 44_100 : 48_000;
}

/** The shape of the sound a format is encoded from: stereo at most for the lossy ones. */
export function soundShape(sound: Pick<Info, 'channels' | 'sampleRate'>, target: Target) {
  return {
    channels: isLossyTarget(target) ? Math.min(2, sound.channels) : sound.channels,
    sampleRate: encodedRate(sound.sampleRate, target),
  };
}

/** The highest MP3 bitrate (kbps) there is at a sample rate. */
function mp3Limit(rate: number): number {
  if (rate >= 32_000) return 320;
  return rate >= 16_000 ? 160 : 64;
}

/** The uncompressed size (bytes) past which a result no longer fits in a page's memory. FLAC takes about half. */
const MAX_RAW: Partial<Record<Target, number>> = { wav: 2e9, flac: 4e9 };

function problemOf(info: Info, target: Target): Problem | null {
  if (!info.codec) return 'unknown';
  if (!info.decode) return 'noDecoder';
  if ((target === 'aac' || target === 'opus') && !info.encode[target]) return 'noEncoder';
  const raw = (info.duration * info.sampleRate * info.channels * info.bits) / 8;
  return raw > (MAX_RAW[target] ?? Infinity) ? 'tooLong' : null;
}

function encodeBitrate(info: Info, { target, bitrate }: Settings, rate: number): number | null {
  if (!isLossyTarget(target)) return null;
  return Math.min(bitrate, target === 'mp3' ? mp3Limit(rate) : info.encode[target as 'aac' | 'opus']);
}

/** Whether a file that already is the format should be made smaller: only when that saves something. */
const shrinks = (info: Info, s: Settings) => s.shrink && isLossyTarget(s.target) && info.bitrate > s.bitrate * 1.1;

export function planFor(info: Info, s: Settings): Plan {
  const { target } = s;
  if (hasCodec(info.codec, target) && !shrinks(info, s))
    return { action: info.tracks === 1 && OUTPUT[target].same.includes(info.container) ? 'keep' : 'copy' };
  const problem = problemOf(info, target);
  if (problem) return { action: 'off', problem };
  const shape = soundShape(info, target);
  return {
    action: 'encode',
    codec: target === 'wav' ? wavCodec(info) : target,
    ...shape,
    bitrate: encodeBitrate(info, s, shape.sampleRate),
  };
}

/** Why none of the files can be made into each format, for the formats where that is so. */
export function blockedTargets(infos: readonly Info[], s: Settings): Partial<Record<Target, Problem>> {
  const blocked: Partial<Record<Target, Problem>> = {};
  for (const target of TARGETS) {
    const plans = infos.map((info) => planFor(info, { ...s, target }));
    const [first] = plans;
    if (first?.action === 'off' && plans.every((p) => p.action === 'off')) blocked[target] = first.problem;
  }
  return blocked;
}

/** Things worth knowing about a run before it starts. */
export type Note = 'lossless' | 'stereo' | 'depth' | 'video' | 'tags' | 'wavTags';

export function notesFor(infos: readonly Info[], s: Settings): Note[] {
  const runs = infos.map((info) => ({ info, plan: planFor(info, s) }));
  const encoded = runs.filter((r) => r.plan.action === 'encode').map((r) => r.info);
  const rewritten = runs.filter((r) => r.plan.action === 'encode' || r.plan.action === 'copy').map((r) => r.info);
  const lossy = isLossyTarget(s.target);
  const notes: [Note, boolean][] = [
    ['lossless', !lossy && encoded.some((i) => isLossyCodec(i.codec))],
    ['stereo', lossy && encoded.some((i) => i.channels > 2)],
    ['depth', s.target === 'flac' && encoded.some((i) => i.bits > 24)],
    ['video', rewritten.some((i) => i.video || i.tracks > 1)],
    [s.target === 'wav' ? 'wavTags' : 'tags', rewritten.some((i) => i.tags)],
  ];
  return notes.filter(([, is]) => is).map(([note]) => note);
}

/** What the settings panel shows for the files read so far (all of them when nothing is known yet). */
export function panelState(infos: readonly Info[], s: Settings) {
  const lossy = isLossyTarget(s.target);
  const encodes = !infos.length || infos.some((i) => planFor(i, s).action === 'encode');
  return {
    blocked: blockedTargets(infos, s),
    notes: notesFor(infos, s),
    encodes,
    /** The bitrate matters when something is encoded, or when it decides what gets smaller. */
    bitrate: lossy && (encodes || s.shrink),
    shrink: lossy && infos.some((i) => hasCodec(i.codec, s.target)),
  };
}

/** "holiday.M4A" → "holiday.mp3": the name stays; the extension is the new format's. */
export function outputName(name: string, target: Target): string {
  const dot = name.lastIndexOf('.');
  return `${dot > 0 ? name.slice(0, dot) : name}.${OUTPUT[target].ext}`;
}

/** Changes whenever a run would give different files, so older results are marked out of date. */
export function runKeyOf({ target, bitrate, shrink }: Settings): string {
  return JSON.stringify(isLossyTarget(target) ? [target, bitrate, shrink] : [target]);
}
