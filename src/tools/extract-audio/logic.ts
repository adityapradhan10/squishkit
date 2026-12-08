/** Pure helpers for the audio extractor. Everything that touches Mediabunny is in media.ts. */
import { formatNumber } from '../../lib/format';
import type { FileKind } from '../../lib/tool';
import { WorkerError } from '../../lib/worker-rpc';

/** The file types the audio can be saved as. */
export type Kind = 'm4a' | 'mp3' | 'opus' | 'ogg' | 'flac' | 'wav' | 'mka';

/** copy: the audio as it is. The rest re-encode it. */
export type Target = 'copy' | 'mp3' | 'wav' | 'aac' | 'opus';

/** Why a target can't be used for the picked track here, or 'ok'. */
export type Support = 'ok' | 'noCopy' | 'noDecoder' | 'noEncoder';

export type ExtractErrorCode = 'unreadable' | 'noAudio' | 'copy' | 'encode';

export class ExtractError extends Error {
  override readonly name = 'ExtractError';
  constructor(readonly code: ExtractErrorCode) {
    super(code);
  }
}

/** The error code of a failed worker call, or null when it isn't one of ours. */
export function extractErrorCode(err: unknown): ExtractErrorCode | null {
  return err instanceof WorkerError && err.name === 'ExtractError' ? ((err.code as ExtractErrorCode | undefined) ?? null) : null;
}

export const EXT: Record<Kind, string> = { m4a: 'm4a', mp3: 'mp3', opus: 'opus', ogg: 'ogg', flac: 'flac', wav: 'wav', mka: 'mka' };

export const MIME: Record<Kind, Extract<FileKind, `audio/${string}`>> = {
  m4a: 'audio/mp4',
  mp3: 'audio/mpeg',
  opus: 'audio/ogg',
  ogg: 'audio/ogg',
  flac: 'audio/flac',
  wav: 'audio/wav',
  mka: 'audio/x-matroska',
};

/** What each re-encoding target writes: the file type and the codec inside it. */
export const ENCODE = {
  mp3: { kind: 'mp3', codec: 'mp3' },
  wav: { kind: 'wav', codec: 'pcm-s16' },
  aac: { kind: 'm4a', codec: 'aac' },
  opus: { kind: 'opus', codec: 'opus' },
} as const satisfies Record<Exclude<Target, 'copy'>, { kind: Kind; codec: string }>;

/** Targets whose quality (bitrate) can be chosen. WAV is not compressed. */
const LOSSY: readonly Target[] = ['mp3', 'aac', 'opus'];
export const BITRATES = [128, 192, 256, 320] as const;
export type Bitrate = (typeof BITRATES)[number];
export const DEFAULT_BITRATE: Bitrate = 192;

export function isLossy(target: Target): boolean {
  return LOSSY.includes(target);
}

/** The file type people expect for a codec (Opus is also valid inside MP4, but an .opus file plays in more places). */
function preferredKind(codec: string): Kind | null {
  if (codec.startsWith('pcm') || codec === 'ulaw' || codec === 'alaw') return 'wav';
  return ({ aac: 'm4a', mp3: 'mp3', opus: 'opus', vorbis: 'ogg', flac: 'flac' } as const)[codec as 'aac'] ?? null;
}

/**
 * The file type a track's compressed audio can be copied into: the expected one for its codec when
 * it can hold it, otherwise Matroska or MP4, which hold nearly everything. `holds(kind)` lists the
 * codecs a file type can contain.
 */
export function copyKind(codec: string | null, holds: (kind: Kind) => readonly string[]): Kind | null {
  if (!codec) return null;
  const order = [preferredKind(codec), 'mka', 'm4a'] as const;
  return order.find((k): k is Kind => k !== null && holds(k).includes(codec)) ?? null;
}

export interface TrackInfo {
  /** 1-based among the audio tracks. */
  readonly number: number;
  readonly codec: string | null;
  readonly channels: number;
  readonly sampleRate: number;
  /** Seconds. */
  readonly duration: number;
  /** A language code, null when the file doesn't say. */
  readonly language: string | null;
  /** The file type a copy is saved as, or null when it can't be copied into one. */
  readonly copy: Kind | null;
  readonly decode: boolean;
}

export interface Encoders {
  /** Whether this browser can encode AAC and Opus (some can't). */
  readonly aac: boolean;
  readonly opus: boolean;
}

export interface Probe {
  readonly tracks: readonly TrackInfo[];
  readonly encoders: Encoders;
}

/** The sample rate Opus is encoded at. */
export const OPUS_RATE = 48000;

/** Whether `target` can be used for `track`; the reason when not. */
export function supportFor(target: Target, track: TrackInfo | undefined, encoders: Encoders | undefined): Support {
  if (!track) return 'noDecoder';
  if (target === 'copy') return track.copy ? 'ok' : 'noCopy';
  if (!track.decode) return 'noDecoder';
  if (target === 'aac' || target === 'opus') return encoders?.[target] ? 'ok' : 'noEncoder';
  return 'ok';
}

/** Why some target is off for this track, for the note under the choices (null when all work). Decoding first: it explains the most. */
export function offReason(track: TrackInfo | undefined, encoders: Encoders | undefined): Exclude<Support, 'ok'> | null {
  for (const target of ['wav', 'copy', 'aac', 'opus'] as const) {
    const s = supportFor(target, track, encoders);
    if (s !== 'ok') return s;
  }
  return null;
}

/** The target a run uses: the picked one where it works here, otherwise the first that does. */
export function effectiveTarget(target: Target, track: TrackInfo | undefined, encoders: Encoders | undefined): Target {
  const order: readonly Target[] = [target, 'copy', 'wav', 'mp3'];
  return order.find((t) => supportFor(t, track, encoders) === 'ok') ?? 'copy';
}

/** "holiday.MP4" → "holiday.m4a": the name stays; the extension is the new file type's. */
export function outputName(name: string, kind: Kind): string {
  const dot = name.lastIndexOf('.');
  return `${dot > 0 ? name.slice(0, dot) : name}.${EXT[kind]}`;
}

/** The file type a run writes: the track's copy type, or the target's own. */
export function kindFor(target: Target, track: TrackInfo): Kind | null {
  return target === 'copy' ? track.copy : ENCODE[target].kind;
}

/** "128 kbps", written the way the language writes it. */
export function formatBitrate(kbps: number, tag: string): string {
  return formatNumber(kbps, tag, { style: 'unit', unit: 'kilobit-per-second', unitDisplay: 'short' });
}

/** Changes whenever a run would give a different file, so an older result is marked out of date. */
export function runKeyOf(target: Target, track: number, bitrate: Bitrate): string {
  return JSON.stringify([target, track, isLossy(target) ? bitrate : null]);
}

/** The track a pick means: the one with that number, or the first when it isn't in this file. */
export function pickTrack(tracks: readonly TrackInfo[], number: number): TrackInfo | undefined {
  return tracks.find((t) => t.number === number) ?? tracks[0];
}

const CODEC_NAMES: Readonly<Record<string, string>> = {
  aac: 'AAC',
  mp3: 'MP3',
  opus: 'Opus',
  vorbis: 'Vorbis',
  flac: 'FLAC',
  ac3: 'AC-3',
  eac3: 'E-AC-3',
  dts: 'DTS',
  truehd: 'TrueHD',
  ulaw: 'μ-law',
  alaw: 'A-law',
};

/** A codec as people write it ("aac" → "AAC", "pcm-s16" → "PCM"); null when the file doesn't say which. */
export function codecLabel(codec: string | null): string | null {
  if (!codec) return null;
  return CODEC_NAMES[codec] ?? (codec.startsWith('pcm') ? 'PCM' : codec);
}

/** The name of a language from its code ("eng" or "en" → "English"); the code itself when Intl doesn't know it. */
export function languageLabel(code: string, tag: string): string {
  try {
    return new Intl.DisplayNames(tag, { type: 'language' }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** What a run would do for the read file: the track, where to find it, how long it is, and the target used. */
export function choose(probe: Probe | undefined, trackNumber: number, target: Target) {
  const track = probe && pickTrack(probe.tracks, trackNumber);
  return { probe, track, number: track?.number ?? 1, duration: track?.duration ?? 0, used: effectiveTarget(target, track, probe?.encoders) };
}
