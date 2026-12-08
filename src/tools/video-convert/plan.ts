/**
 * Decides what happens to each track: copied as it is, re-encoded, or not kept. Pure, so the page
 * can show it before anything runs; the worker then does exactly this.
 */
import { CONTAINERS, type AudioCodec, type AudioInfo, type Container, type Probe, type Track, type VideoCodec, type VideoInfo } from './logic';

/** keep: copy whatever the format can hold. wide: H.264 and AAC, which play nearly everywhere (MP4 and MOV). */
export type Mode = 'keep' | 'wide';

/** Why a track can't be carried over: its codec isn't known, or this browser can't decode it or encode a replacement. */
export type Reason = 'unknown' | 'noWebCodecs' | 'noDecoder' | 'noEncoder';

export type TrackPlan = { readonly id: number; readonly type: Track['type']; readonly from: string | null } & (
  | { readonly action: 'copy' }
  | { readonly action: 'encode'; readonly codec: VideoCodec | AudioCodec; readonly bitrate: number }
  | { readonly action: 'drop'; readonly reason: Reason }
);

/** What the user should know before the run. */
export type Note = 'narrow' | 'noAac' | 'turned' | 'hidden' | 'hdr' | 'transparent' | 'stereo';

export interface Plan {
  readonly container: Container;
  readonly tracks: readonly TrackPlan[];
  readonly notes: readonly Note[];
}

/** same: the file already is what it would be turned into. */
export type Problem = Reason | 'same';

export type Planned = { readonly plan: Plan; readonly problem?: never } | { readonly problem: Problem; readonly plan?: never };

/**
 * What each format is for: the codecs its players expect, which are copied, and what the others are
 * re-encoded to, best first. MP4 could technically hold more (VP8, Vorbis, uncompressed sound), as
 * could MOV (VP9, Opus), but next to nothing plays such files.
 */
const FORMATS: Readonly<Record<Container, { holds: (codec: string) => boolean; video: readonly VideoCodec[]; audio: readonly AudioCodec[] }>> = {
  mp4: { holds: (c) => ['avc', 'hevc', 'vp9', 'av1', 'aac', 'mp3', 'opus', 'flac', 'ac3', 'eac3'].includes(c), video: ['avc', 'vp9'], audio: ['aac', 'opus'] },
  mov: { holds: (c) => ['avc', 'hevc', 'prores', 'aac', 'mp3', 'ac3', 'eac3', 'ulaw', 'alaw'].includes(c) || c.startsWith('pcm'), video: ['avc'], audio: ['aac', 'pcm-s16'] },
  webm: { holds: (c) => ['vp8', 'vp9', 'av1', 'opus', 'vorbis'].includes(c), video: ['vp9', 'vp8', 'av1'], audio: ['opus'] },
  mkv: { holds: (c) => !['pcm-s8', 'pcm-f32be', 'pcm-f64be', 'ulaw', 'alaw'].includes(c), video: ['avc', 'vp9', 'vp8', 'av1'], audio: ['aac', 'opus'] },
};

const isApple = (c: Container) => c === 'mp4' || c === 'mov';

/** Copying may move a start by this much (seconds); encoders put a little silence before the sound, which WebM and MKV can't hide. */
export const MAX_SHIFT = 0.2;

/** WebM and MKV can't turn a picture or hide its first part when it is shown, so it has to be drawn anew. */
function mustRedraw(v: VideoInfo, container: Container): 'turned' | 'hidden' | null {
  if (isApple(container)) return null;
  if (v.turned) return 'turned';
  return v.hidden > MAX_SHIFT ? 'hidden' : null;
}

/** Whether a track plays on nearly every device when it is in an MP4 or MOV. */
function isWide(t: Track): boolean {
  return t.type === 'video' ? t.codec === 'avc' && t.common : t.codec === 'aac' || t.codec === 'mp3';
}

/** Bits a codec needs for the same picture, next to H.264. */
const CODEC_COST: Readonly<Record<string, number>> = { avc: 1, hevc: 0.6, vp9: 0.7, vp8: 1.1, av1: 0.6 };

/** A bitrate that keeps a re-encoded picture close to the original: the original's, a quarter more, and weighed by how well each codec packs. Kept within what the size can use. */
export function pictureRate(v: VideoInfo, codec: VideoCodec): number {
  const pixels = v.width * v.height * v.frameRate;
  const cost = CODEC_COST[codec]!;
  const wanted = ((v.bitrate * 1.25) / (CODEC_COST[v.codec ?? ''] ?? 1)) * cost;
  return Math.round(Math.max(50_000, pixels * 0.03 * cost, Math.min(pixels * 0.3 * cost, wanted)));
}

/** AAC encoders in browsers take 96 to 192 kb/s; Opus is at its best by the same rates. */
const soundRate = (a: AudioInfo) => (a.channels === 1 ? 96_000 : 160_000);

function encodePlan(t: Track, container: Container, wide: boolean): { codec: VideoCodec | AudioCodec; bitrate: number } | null {
  if (t.type === 'audio') {
    const codec = FORMATS[container].audio.find((c) => t.encode.includes(c) && (!wide || c === 'aac'));
    return codec ? { codec, bitrate: soundRate(t) } : null;
  }
  const codec = FORMATS[container].video.find((c) => t.encode.includes(c) && (!wide || c === 'avc'));
  return codec ? { codec, bitrate: pictureRate(t, codec) } : null;
}

function whyNot(t: Track, p: Probe): Reason {
  if (!t.codec) return 'unknown';
  if (!p.webCodecs) return 'noWebCodecs';
  return t.decode ? 'noEncoder' : 'noDecoder';
}

function canCopy(t: Track, container: Container): boolean {
  return t.codec !== null && FORMATS[container].holds(t.codec) && !(t.type === 'video' && mustRedraw(t, container));
}

function planTrack(t: Track, p: Probe, o: { container: Container; wide: boolean }): TrackPlan {
  const base = { id: t.id, type: t.type, from: t.codec };
  if (canCopy(t, o.container) && (!o.wide || isWide(t))) return { ...base, action: 'copy' };
  const encode = t.decode ? encodePlan(t, o.container, o.wide) : null;
  if (encode) return { ...base, action: 'encode', ...encode };
  // Sound that can't become AAC is still worth having; a picture that can't become H.264 defeats the purpose.
  if (o.wide && t.type === 'audio') return planTrack(t, p, { ...o, wide: false });
  return { ...base, action: 'drop', reason: whyNot(t, p) };
}

const become = (t: Track, plan: TrackPlan | undefined) => {
  if (!plan || plan.action === 'drop') return null;
  return plan.action === 'copy' ? (isWide(t) ? 'wide' : 'narrow') : ['avc', 'aac'].includes(plan.codec) ? 'wide' : 'narrow';
};

const NOTES: Readonly<Record<Note, (x: { t: Track; plan: TrackPlan; container: Container; wide: boolean }) => boolean>> = {
  narrow: (x) => isApple(x.container) && !x.wide && become(x.t, x.plan) === 'narrow',
  noAac: (x) => x.wide && x.t.type === 'audio' && become(x.t, x.plan) === 'narrow',
  turned: (x) => x.t.type === 'video' && x.plan.action === 'encode' && mustRedraw(x.t, x.container) === 'turned',
  hidden: (x) => x.t.type === 'video' && x.plan.action === 'encode' && mustRedraw(x.t, x.container) === 'hidden',
  hdr: (x) => x.t.type === 'video' && x.plan.action === 'encode' && x.t.hdr,
  transparent: (x) => x.t.type === 'video' && x.t.transparent && (x.plan.action === 'encode' || isApple(x.container)) && x.plan.action !== 'drop',
  stereo: (x) => x.t.type === 'audio' && x.plan.action === 'encode' && x.plan.codec !== 'pcm-s16' && x.t.channels > 2,
};

export function planFor(p: Probe, container: Container, mode: Mode): Planned {
  const wide = mode === 'wide' && isApple(container);
  const tracks = p.tracks.map((t) => planTrack(t, p, { container, wide }));
  const main = tracks.find((t) => t.id === p.video.id)!;
  if (main.action === 'drop') return { problem: main.reason };
  // Nothing would change, or a track this browser can't handle would only get lost.
  if (container === p.container && tracks.every((t) => t.action !== 'encode')) return { problem: 'same' };
  const notes = (Object.keys(NOTES) as Note[]).filter((n) => p.tracks.some((t, i) => NOTES[n]({ t, plan: tracks[i]!, container, wide })));
  return { plan: { container, tracks, notes } };
}

/** Whether the file has sound and none of it can be kept. */
export function losesSound(plan: Plan): boolean {
  const sound = plan.tracks.filter((x) => x.type === 'audio');
  return sound.length > 0 && sound.every((x) => x.action === 'drop');
}

/** What the user picked; null: not yet, so the best for this file is used. */
export interface Settings {
  readonly container: Container | null;
  readonly mode: Mode | null;
}

/** Everything the settings panel shows: which formats and modes can be picked, the ones in use, and what they give. */
export interface Choice {
  readonly container: Container;
  readonly mode: Mode;
  /** Why each format can't be picked; null: it can. */
  readonly containers: Readonly<Record<Container, Problem | null>>;
  /** The same for the modes; null when both come to the same, so there is nothing to choose. */
  readonly modes: Readonly<Record<Mode, Problem | null>> | null;
  readonly planned: Planned;
}

const MODES: readonly Mode[] = ['keep', 'wide'];

/**
 * The format used when none is picked: MP4, which is what most people need. A video that already is
 * an MP4 stays one only to get H.264 and AAC; otherwise it becomes a WebM, the next most asked for.
 * A format that would lose all the sound is used only when every other would too.
 */
function firstChoice(containers: Choice['containers'], planOf: (c: Container) => Plan | undefined): Container {
  const open = CONTAINERS.filter((c) => !containers[c]);
  const silent = (c: Container) => losesSound(planOf(c)!);
  return open.find((c) => !silent(c)) ?? open[0] ?? 'mp4';
}

export function choose(p: Probe, s: Settings): Choice {
  const plans = (c: Container) => ({ keep: planFor(p, c, 'keep'), wide: planFor(p, c, 'wide') });
  const planOf = (c: Container) => plans(c).keep.plan ?? plans(c).wide.plan;
  // An MP4 that could only change by getting H.264: why it can't says more than that it is an MP4.
  const problemOf = (c: Container) => {
    const { keep, wide } = plans(c);
    return planOf(c) ? null : ((keep.problem === 'same' ? wide.problem : keep.problem) ?? null);
  };
  const containers = Object.fromEntries(CONTAINERS.map((c) => [c, problemOf(c)])) as Record<Container, Problem | null>;
  const container = s.container && !containers[s.container] ? s.container : firstChoice(containers, planOf);
  const both = plans(container);
  const modes = { keep: both.keep.problem ?? null, wide: both.wide.problem ?? null };
  const mode = MODES.find((m) => m === s.mode && !modes[m]) ?? MODES.find((m) => !modes[m]) ?? 'keep';
  const alike = JSON.stringify(both.keep.plan?.tracks) === JSON.stringify(both.wide.plan?.tracks);
  return { container, mode, containers, modes: alike ? null : modes, planned: both[mode] };
}

/** Changes whenever a run would give a different file, so an older result is marked out of date. */
export function runKeyOf(choice: Choice | null): string {
  return JSON.stringify(choice?.planned.plan ?? null);
}
