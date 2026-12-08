/** What the page and the worker share: the file's details, the errors, and small helpers. What happens to each track is decided in plan.ts. */
import { WorkerError } from '../../lib/worker-rpc';
import type { Extras } from './extras';

export type Container = 'mp4' | 'mov' | 'webm' | 'mkv';
export const CONTAINERS: readonly Container[] = ['mp4', 'webm', 'mov', 'mkv'];

/** The codecs tracks are re-encoded to. */
export type VideoCodec = 'avc' | 'vp9' | 'vp8' | 'av1';
export type AudioCodec = 'aac' | 'opus' | 'pcm-s16';
export const VIDEO_CODECS: readonly VideoCodec[] = ['avc', 'vp9', 'vp8', 'av1'];
export const AUDIO_CODECS: readonly AudioCodec[] = ['aac', 'opus', 'pcm-s16'];

interface TrackInfo {
  readonly id: number;
  /** Null: a codec Mediabunny doesn't know, which can't be copied or decoded. */
  readonly codec: string | null;
  /** Bits per second. */
  readonly bitrate: number;
  readonly decode: boolean;
}

export interface VideoInfo extends TrackInfo {
  readonly type: 'video';
  /** As it is shown (upright, square pixels). */
  readonly width: number;
  readonly height: number;
  readonly frameRate: number;
  /** H.264 in the 8-bit 4:2:0 form that plays nearly everywhere (10-bit H.264 doesn't). */
  readonly common: boolean;
  /** Shown rotated or mirrored by a flag in the file. */
  readonly turned: boolean;
  /** Seconds of picture the file hides before its start (a trim that kept the data). */
  readonly hidden: number;
  readonly hdr: boolean;
  readonly transparent: boolean;
  /** The codecs this browser can encode at this size. */
  readonly encode: readonly VideoCodec[];
}

export interface AudioInfo extends TrackInfo {
  readonly type: 'audio';
  readonly channels: number;
  readonly sampleRate: number;
  readonly encode: readonly AudioCodec[];
}

export type Track = VideoInfo | AudioInfo;

/** What reading the file gave, and what this browser can do with it. */
export interface Probe {
  readonly container: Container;
  readonly bytes: number;
  /** Seconds. */
  readonly duration: number;
  readonly webCodecs: boolean;
  /** The main picture. */
  readonly video: VideoInfo;
  /** Every video and audio track, the main picture included, in the file's order. */
  readonly tracks: readonly Track[];
  /** What else is in the file, none of which can be carried over. */
  readonly extras: Extras;
}

export type ConvertErrorCode = 'unreadable' | 'noVideo' | 'encode';

export class ConvertError extends Error {
  override readonly name = 'ConvertError';
  constructor(readonly code: ConvertErrorCode) {
    super(code);
  }
}

/** The code of a failed worker call; null when it isn't one of ours. */
export function convertError(err: unknown): ConvertErrorCode | null {
  return err instanceof WorkerError && err.name === 'ConvertError' ? (err.code as ConvertErrorCode) : null;
}

export const MIME = { mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', mkv: 'video/x-matroska' } as const satisfies Record<Container, string>;
export const CONTAINER_NAME: Readonly<Record<Container, string>> = { mp4: 'MP4', mov: 'MOV', webm: 'WebM', mkv: 'MKV' };

/** "holiday.MOV" → "holiday.mp4", and "holiday.mp4" → "holiday-converted.mp4" so the two are told apart. */
export function outputName(name: string, container: Container): string {
  const dot = name.lastIndexOf('.');
  const base = dot > 0 ? name.slice(0, dot) : name;
  const same = dot > 0 && name.slice(dot + 1).toLowerCase() === container;
  return `${base}${same ? '-converted' : ''}.${container}`;
}

/** Whether an H.264 codec string ("avc1.64001f") names a profile that plays nearly everywhere: Baseline, Main, Extended or High. */
export function isCommonAvc(codec: string | null): boolean {
  return /^avc[13]\.(42|4d|58|64)/i.test(codec ?? '');
}

/** Encoders need even sides. */
export const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);

/** Re-encoded sound is stereo at most, at a rate the codec's encoders accept; uncompressed sound keeps its shape. */
export function soundShape(a: Pick<AudioInfo, 'channels' | 'sampleRate'>, codec: AudioCodec) {
  if (codec === 'pcm-s16') return { numberOfChannels: a.channels, sampleRate: a.sampleRate };
  return { numberOfChannels: Math.min(2, a.channels), sampleRate: codec === 'aac' && a.sampleRate === 44_100 ? 44_100 : 48_000 };
}
