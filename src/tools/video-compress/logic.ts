/** What the page and the worker share: the file's details, the errors, and small helpers. How to compress is decided in plan.ts. */
import { WorkerError } from '../../lib/worker-rpc';

export type Container = 'mp4' | 'webm';
export type VideoCodec = 'avc' | 'vp9' | 'vp8' | 'av1';
export type AudioCodec = 'aac' | 'opus';

/** The largest the picture's shorter side may be; keep: as it is. */
export type Cap = 'keep' | '1080' | '720' | '480';
export const CAPS: readonly Cap[] = ['keep', '1080', '720', '480'];

export interface Size {
  readonly width: number;
  readonly height: number;
}

export interface AudioInfo {
  readonly codec: string | null;
  readonly channels: number;
  /** Bits per second. */
  readonly bitrate: number;
  /** The codecs this browser can re-encode it to (none when it can't decode it). */
  readonly encode: readonly AudioCodec[];
}

/** What reading the file gave, and what this browser can do with it. */
export interface Probe extends Size {
  readonly bytes: number;
  /** Seconds. */
  readonly duration: number;
  readonly codec: string | null;
  readonly frameRate: number;
  readonly audio: AudioInfo | null;
  readonly webCodecs: boolean;
  readonly decode: boolean;
  /** The codecs this browser can encode, at each size. */
  readonly encode: Readonly<Record<Cap, readonly VideoCodec[]>>;
}

export type CompressErrorCode = 'unreadable' | 'noVideo' | 'encode' | 'notSmaller';

export class CompressError extends Error {
  override readonly name = 'CompressError';
  constructor(
    readonly code: CompressErrorCode,
    readonly detail: { readonly bytes?: number } = {},
  ) {
    super(code);
  }
}

/** The code of a failed worker call, with the size a result that wasn't smaller had; null when it isn't one of ours. */
export function compressError(err: unknown): { code: CompressErrorCode; bytes: number } | null {
  if (!(err instanceof WorkerError) || err.name !== 'CompressError') return null;
  return { code: err.code as CompressErrorCode, bytes: Number(err.detail?.['bytes'] ?? 0) };
}

export const MIME = { mp4: 'video/mp4', webm: 'video/webm' } as const satisfies Record<Container, string>;
export const CONTAINER_NAME: Readonly<Record<Container, string>> = { mp4: 'MP4', webm: 'WebM' };

/** "holiday.MOV" → "holiday-compressed.mp4". */
export function outputName(name: string, container: Container): string {
  const dot = name.lastIndexOf('.');
  return `${dot > 0 ? name.slice(0, dot) : name}-compressed.${container}`;
}

/** Encoders need even sides. */
const even = (n: number) => Math.max(2, Math.round(n / 2) * 2);

/** The picture's size under a cap on its shorter side (so "720p" means the same for portrait videos). Never larger than it was, apart from rounding to even. */
export function scaled({ width, height }: Size, cap: Cap): Size {
  const ratio = cap === 'keep' ? 1 : Math.min(1, Number(cap) / Math.min(width, height));
  return { width: even(width * ratio), height: even(height * ratio) };
}

/** The caps that make this picture smaller, after "keep". */
export function capsFor(size: Size): Cap[] {
  return CAPS.filter((c) => c === 'keep' || Number(c) < Math.min(size.width, size.height));
}

/** The sound's bitrate and the rest, which is the picture's. A file's own claims are often missing, so it is worked out from its size. */
export function videoBitrate(p: Pick<Probe, 'bytes' | 'duration' | 'audio'>): number {
  const total = totalBitrate(p);
  return Math.max(total * 0.1, total - (p.audio?.bitrate ?? 0));
}

export function totalBitrate(p: Pick<Probe, 'bytes' | 'duration'>): number {
  return (p.bytes * 8) / p.duration;
}
