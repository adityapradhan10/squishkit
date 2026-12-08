/** Pure helpers for the video trimmer. Everything that touches Mediabunny is in media.ts. */
import type { RangeProblem } from '../../lib/timecode';
import { WorkerError } from '../../lib/worker-rpc';

/** The containers the trimmer reads, and writes back unchanged. */
export type Container = 'mp4' | 'mov' | 'webm' | 'mkv';

/** fast: copies the compressed video, starting at a keyframe. exact: re-encodes the video. */
export type Mode = 'fast' | 'exact';

/** Why exact (re-encoded) cuts can't be made in this browser, or 'ok'. */
export type ExactSupport = 'ok' | 'noWebCodecs' | 'noDecoder' | 'noEncoder';

export type TrimErrorCode = RangeProblem | 'unreadable' | 'noVideo' | 'copy' | 'encode' | 'audio';

export class TrimError extends Error {
  override readonly name = 'TrimError';
  constructor(readonly code: TrimErrorCode) {
    super(code);
  }
}

/** The error code of a failed worker call, or null when it isn't one of ours. */
export function trimErrorCode(err: unknown): TrimErrorCode | null {
  return err instanceof WorkerError && err.name === 'TrimError' ? ((err.code as TrimErrorCode | undefined) ?? null) : null;
}

const EXTENSIONS: Record<Container, readonly string[]> = {
  mp4: ['mp4', 'm4v'],
  mov: ['mov', 'qt'],
  webm: ['webm'],
  mkv: ['mkv'],
};

export const MIME: Record<Container, 'video/mp4' | 'video/quicktime' | 'video/webm' | 'video/x-matroska'> = {
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
  mkv: 'video/x-matroska',
};

/** "holiday.MP4" → "holiday-trimmed.MP4": the name and extension stay; the extension is fixed if it doesn't match the container. */
export function outputName(name: string, container: Container): string {
  const dot = name.lastIndexOf('.');
  const base = dot > 0 ? name.slice(0, dot) : name;
  const ext = dot > 0 ? name.slice(dot + 1) : '';
  const keep = EXTENSIONS[container].includes(ext.toLowerCase());
  return `${base}-trimmed.${keep ? ext : EXTENSIONS[container][0]}`;
}

/** Codecs to try for a re-encode, best first: the source's own, then any the container can hold. */
export function codecOrder<C extends string>(source: C | null, supported: readonly C[]): C[] {
  const first = source && supported.includes(source) ? [source] : [];
  return [...first, ...supported.filter((c) => c !== source)];
}

/** Times closer than this (half a millisecond) count as the same moment. */
const SAME = 0.0005;

/** Whether a fast cut starts before the asked `start`, at an earlier keyframe. */
export function snapsEarlier(start: number, keyframe: number): boolean {
  return start - keyframe > SAME;
}

/** What the panel says about a fast cut: it starts at an earlier keyframe, or right on the start. */
export function fastNote(start: number, keyframe: number | null): 'fastSnap' | 'fastOnKey' | null {
  if (keyframe === null) return null;
  return snapsEarlier(start, keyframe) ? 'fastSnap' : 'fastOnKey';
}

/** The mode a run uses: exact only where this browser can re-encode the video. */
export function effectiveMode(mode: Mode, exact: ExactSupport | undefined): Mode {
  return mode === 'exact' && exact === 'ok' ? 'exact' : 'fast';
}

/**
 * A new start–end pair from the range slider. The slider moves in steps, so a thumb pushed to the
 * last step means the very end, not the last whole step before it. Also says which time to show
 * in the player: the thumb that moved.
 */
export function fromSlider(prev: readonly [number, number], next: readonly number[], duration: number) {
  const step = sliderStep(duration);
  const start = next[0] ?? prev[0];
  const raw = next[1] ?? prev[1];
  const end = raw > duration - step ? duration : raw;
  return { start, end, seek: start !== prev[0] ? start : end };
}

/** Slider step: a tenth of a second, or coarser for long videos so the keys still move it usefully. */
export function sliderStep(duration: number): number {
  return duration > 600 ? 1 : 0.1;
}

export type ModeNote = 'fastSnap' | 'fastOnKey' | 'exactNote';

/** The notes under the mode choice: how this cut will behave, and why exact cuts are off (if they are). */
export function modeNotes(mode: Mode, exact: ExactSupport, cut: { start: number; keyframe: number | null }) {
  const note: ModeNote | null = mode === 'exact' ? 'exactNote' : fastNote(cut.start, cut.keyframe);
  return { note, off: exact === 'ok' ? null : exact };
}

/** `x` when it belongs to the file with this id (state left over from a replaced file doesn't). */
export function forFile<T extends { readonly id: string }>(x: T | null | undefined, id: string | undefined): T | null {
  return x && x.id === id ? x : null;
}

/** The keyframe lookup a fast cut needs (none for an exact cut, or before the file is read). */
export function keyframeQuery(clip: { id: string; start: number } | null, file: Blob | undefined, mode: Mode) {
  return clip && file && mode === 'fast' ? { key: clip.id, file, at: clip.start } : null;
}

/** Whether exact cuts work for the read file; until it is read, they don't. */
export function exactOf(probe: { readonly exact: ExactSupport } | undefined): ExactSupport {
  return probe?.exact ?? 'noWebCodecs';
}

/** Changes whenever a run would give a different clip, so an older result is marked out of date. */
export function runKeyOf(mode: Mode, clip: { readonly start: number; readonly end: number } | null): string {
  return JSON.stringify([mode, clip?.start, clip?.end]);
}
