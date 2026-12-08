/**
 * Decides how to compress: container, codecs, size and bitrates, from what the file is, what this
 * browser can encode and what the user asked for. Pure, so the page can show the result (and its
 * estimated size) before anything runs; the worker then does exactly this.
 */
import { capsFor, scaled, videoBitrate, type AudioCodec, type AudioInfo, type Cap, type Container, type Probe, type Size, type VideoCodec } from './logic';

export type Goal = 'small' | 'balanced' | 'high' | 'target';

export interface Settings {
  readonly goal: Goal;
  /** Bytes; used by the 'target' goal. */
  readonly target: number;
  readonly cap: Cap;
  readonly keepAudio: boolean;
}

export type AudioPlan = { readonly mode: 'none' } | { readonly mode: 'copy'; readonly codec: string; readonly bitrate: number } | { readonly mode: 'encode'; readonly codec: AudioCodec; readonly bitrate: number };

export interface Plan extends Size {
  readonly container: Container;
  readonly codec: VideoCodec;
  /** Bits per second. */
  readonly bitrate: number;
  readonly audio: AudioPlan;
  /** About how large the result will be, in bytes. */
  readonly estimate: number;
  /** The size it must not go over, in bytes ('target' goal). */
  readonly target: number | null;
  /** blurry: few bits for this many pixels. notSmaller: it probably won't shrink. */
  readonly warning: 'blurry' | 'notSmaller' | null;
}

/** Why this file can't be compressed here with these settings. */
export type Problem = 'noWebCodecs' | 'noDecoder' | 'noEncoder' | 'audio' | 'already' | 'tooSmall';

export type Planned = { readonly plan: Plan; readonly problem?: never } | { readonly problem: Problem; readonly plan?: never };

/** What each container is written with, best first. MP4 with H.264 plays nearly everywhere, so it is tried first; AV1 is slow to encode, so last. */
const ROUTES: readonly { container: Container; codecs: readonly VideoCodec[]; audio: AudioCodec; copies: readonly string[] }[] = [
  { container: 'mp4', codecs: ['avc'], audio: 'aac', copies: ['aac', 'mp3'] },
  { container: 'webm', codecs: ['vp9', 'vp8', 'av1'], audio: 'opus', copies: ['opus', 'vorbis'] },
];
type Route = (typeof ROUTES)[number];

/** Bits per second for 1080p at 30 frames a second in H.264; `share`: the most of the original's own bitrate to spend, so it always shrinks. */
const PRESETS = {
  small: { bitrate: 2_000_000, share: 0.35, audio: 64_000 },
  balanced: { bitrate: 4_000_000, share: 0.6, audio: 96_000 },
  high: { bitrate: 8_000_000, share: 0.8, audio: 160_000 },
} as const;

/** Bits a codec needs for the same picture, next to H.264. */
const CODEC_COST: Readonly<Record<VideoCodec, number>> = { avc: 1, vp9: 0.7, vp8: 1.1, av1: 0.6 };

/** Browsers' AAC encoders take only a few bitrates; this is the lowest. */
const AAC_MIN = 96_000;
const OPUS_MIN = 48_000;

/** Aim this far under a target size: encoders don't hit a bitrate exactly. */
const MARGIN = 0.95;

/** Goes at one video, at most. */
const MAX_TRIES = 3;

const pixelRate = (s: Size, p: Probe) => s.width * s.height * p.frameRate;

/** The least an encoder can do something useful with, in bits per second. */
const leastVideo = (s: Size, p: Probe) => Math.max(16_000, pixelRate(s, p) * 0.003);

/** What the container adds around each frame and each bit of sound, in bits per second. */
const overhead = (p: Probe, audio: AudioPlan) => (p.frameRate * 16 + (audio.mode === 'none' ? 0 : 50 * 12)) * 8;

/** A file's headers and index, however short the video, in bytes. */
const HEADERS = 1000;

const rateOf = (a: AudioPlan) => (a.mode === 'none' ? 0 : a.bitrate);

/** The original's picture bitrate, less when the picture gets smaller. */
function sourceRate(p: Probe, size: Size): number {
  return videoBitrate(p) * Math.min(1, (size.width * size.height) / (p.width * p.height)) ** 0.75;
}

/** The bitrate to aim for in the sound; a target size leaves it about a tenth. */
function wantedAudio(p: Probe, s: Settings): number {
  if (s.goal !== 'target') return PRESETS[s.goal].audio;
  return Math.min(128_000, Math.max(OPUS_MIN, ((s.target * 8) / p.duration) * 0.1));
}

/** How to carry the sound: copied when it is small enough already, re-encoded when that saves something, copied if it must be. Null: this container can't have it. */
function audioPlan(audio: AudioInfo | null, route: Route, wanted: number): AudioPlan | null {
  if (!audio) return { mode: 'none' };
  const copy: AudioPlan | null = audio.codec && route.copies.includes(audio.codec) ? { mode: 'copy', codec: audio.codec, bitrate: audio.bitrate } : null;
  const mono = audio.channels === 1 ? 0.6 : 1;
  const bitrate = Math.round(route.audio === 'aac' ? Math.max(AAC_MIN, wanted) : wanted * mono);
  if (copy && audio.bitrate <= bitrate * 1.25) return copy;
  return audio.encode.includes(route.audio) ? { mode: 'encode', codec: route.audio, bitrate: aacStep(route.audio, bitrate) } : copy;
}

/** AAC encoders accept 96, 128 and 160 kb/s; others take any bitrate. */
function aacStep(codec: AudioCodec, bitrate: number): number {
  return codec === 'aac' ? Math.min(160_000, Math.floor(bitrate / 32_000) * 32_000) : bitrate;
}

function presetRate(p: Probe, size: Size, o: { goal: Exclude<Goal, 'target'>; codec: VideoCodec }): number {
  const preset = PRESETS[o.goal];
  // Twice the frames don't need twice the bits: most of each frame repeats the one before.
  const picture = ((size.width * size.height) / (1920 * 1080)) ** 0.85 * (p.frameRate / 30) ** 0.5;
  return Math.max(leastVideo(size, p), Math.min(preset.bitrate * picture * CODEC_COST[o.codec], sourceRate(p, size) * preset.share));
}

function targetRate(p: Probe, size: Size, o: { target: number; audio: AudioPlan }): number {
  const left = ((o.target * MARGIN - HEADERS) * 8) / p.duration - rateOf(o.audio) - overhead(p, o.audio);
  return Math.min(left, sourceRate(p, size));
}

function warn(p: Probe, plan: Omit<Plan, 'warning'>): Plan['warning'] {
  if (plan.estimate >= p.bytes) return 'notSmaller';
  return plan.target && plan.bitrate < pixelRate(plan, p) * 0.02 * CODEC_COST[plan.codec] ? 'blurry' : null;
}

/** The plan for one container, or why it can't be used. */
function planRoute(p: Probe, s: Settings, route: Route): Planned {
  const codec = route.codecs.find((c) => p.encode[s.cap].includes(c));
  if (!codec) return { problem: 'noEncoder' };
  const audio = audioPlan(s.keepAudio ? p.audio : null, route, wantedAudio(p, s));
  if (!audio) return { problem: 'audio' };
  const size = scaled(p, s.cap);
  const bitrate = Math.round(s.goal === 'target' ? targetRate(p, size, { target: s.target, audio }) : presetRate(p, size, { goal: s.goal, codec }));
  if (bitrate < Math.floor(leastVideo(size, p))) return { problem: 'tooSmall' };
  const estimate = HEADERS + Math.round(((bitrate + rateOf(audio) + overhead(p, audio)) * p.duration) / 8);
  const plan = { ...size, container: route.container, codec, bitrate, audio, estimate, target: s.goal === 'target' ? s.target : null };
  return { plan: { ...plan, warning: warn(p, plan) } };
}

function unusable(p: Probe, s: Settings): Problem | null {
  if (!p.webCodecs) return 'noWebCodecs';
  if (!p.decode) return 'noDecoder';
  return s.goal === 'target' && s.target >= p.bytes ? 'already' : null;
}

/** When no container works, the problem the user can do most about. */
const TELL: readonly Problem[] = ['tooSmall', 'audio', 'noEncoder'];

export function planFor(p: Probe, settings: Settings): Planned {
  const s = { ...settings, cap: capFor(p, settings.cap) };
  const stop = unusable(p, s);
  if (stop) return { problem: stop };
  const tried = ROUTES.map((r) => planRoute(p, s, r));
  const works = tried.find((t) => t.plan);
  return works ?? { problem: TELL.find((x) => tried.some((t) => t.problem === x)) ?? 'noEncoder' };
}

/** The cap in use: the picked one, unless this picture is already that small. */
export function capFor(p: Size, cap: Cap): Cap {
  return capsFor(p).includes(cap) ? cap : 'keep';
}

/** How one go at the video turned out: the bitrate asked for, and the size it gave. */
export interface Attempt {
  readonly bitrate: number;
  readonly bytes: number;
}

/**
 * The bitrate for another go when the last one came out too large: over the target size, or no
 * smaller than the original. Browsers' encoders can miss a bitrate by a lot, so it is corrected by
 * what the last go really gave. Null when the size is fine, or when the encoder has stopped getting
 * smaller (it is at its lowest quality; only a lower resolution helps then).
 */
export function nextRate(plan: Plan, p: Probe, tries: readonly Attempt[]): number | null {
  const last = tries.at(-1)!;
  const before = tries.at(-2);
  if (last.bytes <= (plan.target ?? p.bytes - 1) || tries.length >= MAX_TRIES) return null;
  if (before && last.bytes > before.bytes * 0.95) return null;
  const sound = (rateOf(plan.audio) * p.duration) / 8;
  const aim = plan.target ? plan.target * MARGIN : plan.estimate;
  const next = Math.floor(last.bitrate * Math.min(0.95, (aim - sound) / Math.max(1, last.bytes - sound)));
  return next >= 1000 ? next : null;
}

/** Changes whenever a run would give a different file, so an older result is marked out of date. */
export function runKeyOf(planned: Planned | null): string {
  return JSON.stringify(planned?.plan ?? null);
}
