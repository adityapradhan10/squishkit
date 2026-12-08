import { describe, expect, it } from 'vitest';
import { WorkerError } from '../../lib/worker-rpc';
import { factsOf } from './facts';
import en from './i18n/en';
import { capsFor, compressError, outputName, scaled, totalBitrate, videoBitrate, type AudioInfo, type Probe, type VideoCodec } from './logic';
import { capFor, nextRate, planFor, runKeyOf, type Plan, type Planned, type Settings } from './plan';

const every = (codecs: readonly VideoCodec[]) => ({ keep: codecs, '1080': codecs, '720': codecs, '480': codecs });
const aac: AudioInfo = { codec: 'aac', channels: 2, bitrate: 128_000, encode: ['aac', 'opus'] };
/** A minute of 1080p phone video at about 16 Mb/s. */
const phone = (over: Partial<Probe> = {}): Probe => ({
  width: 1920,
  height: 1080,
  bytes: 120_000_000,
  duration: 60,
  codec: 'hevc',
  frameRate: 30,
  audio: aac,
  webCodecs: true,
  decode: true,
  encode: every(['avc', 'vp9', 'vp8', 'av1']),
  ...over,
});
const settings = (over: Partial<Settings> = {}): Settings => ({ goal: 'balanced', target: 25_000_000, cap: 'keep', keepAudio: true, ...over });
const plan = (p: Planned): Plan => {
  if (!p.plan) throw new Error(`no plan: ${p.problem}`);
  return p.plan;
};

describe('factsOf', () => {
  it('lists the details, and says when there is no sound or an unknown codec', () => {
    expect(Object.fromEntries(factsOf(en, 'en', phone()))).toMatchObject({ Size: '120 MB', Video: 'H.265', Audio: 'AAC', Bitrate: '16 Mb/s' });
    expect(Object.fromEntries(factsOf(en, 'en', phone({ codec: null, audio: null })))).toMatchObject({ Video: 'Unknown', Audio: 'None' });
    expect(Object.fromEntries(factsOf(en, 'en', phone({ audio: { ...aac, codec: null } })))).toMatchObject({ Audio: 'Unknown' });
  });
});

describe('sizes', () => {
  it('caps the shorter side, keeps the shape and gives even sides', () => {
    expect(scaled({ width: 1920, height: 1080 }, '720')).toEqual({ width: 1280, height: 720 });
    expect(scaled({ width: 1080, height: 1920 }, '720')).toEqual({ width: 720, height: 1280 });
    expect(scaled({ width: 1920, height: 1080 }, '480')).toEqual({ width: 854, height: 480 });
    expect(scaled({ width: 641, height: 361 }, 'keep')).toEqual({ width: 642, height: 362 });
    expect(scaled({ width: 320, height: 240 }, '1080')).toEqual({ width: 320, height: 240 });
    expect(scaled({ width: 1, height: 1 }, 'keep')).toEqual({ width: 2, height: 2 });
  });
  it('offers only caps that make the picture smaller', () => {
    expect(capsFor({ width: 3840, height: 2160 })).toEqual(['keep', '1080', '720', '480']);
    expect(capsFor({ width: 1080, height: 1920 })).toEqual(['keep', '720', '480']);
    expect(capsFor({ width: 640, height: 480 })).toEqual(['keep']);
    expect(capFor({ width: 640, height: 480 }, '720')).toBe('keep');
    expect(capFor({ width: 1920, height: 1080 }, '720')).toBe('720');
  });
});

describe('bitrates', () => {
  it('works the picture’s bitrate out from the file’s size', () => {
    expect(totalBitrate(phone())).toBe(16_000_000);
    expect(videoBitrate(phone())).toBe(16_000_000 - 128_000);
    // A file that is nearly all sound still has some picture.
    expect(videoBitrate(phone({ bytes: 960_000 }))).toBeCloseTo(12_800);
  });
});

describe('planFor: codec and container', () => {
  it('prefers H.264 in MP4', () => {
    expect(plan(planFor(phone(), settings()))).toMatchObject({ container: 'mp4', codec: 'avc', width: 1920, height: 1080 });
  });
  it('falls back to WebM: VP9, then VP8, then AV1', () => {
    expect(plan(planFor(phone({ encode: every(['av1', 'vp8', 'vp9']) }), settings()))).toMatchObject({ container: 'webm', codec: 'vp9', audio: { mode: 'encode', codec: 'opus' } });
    expect(plan(planFor(phone({ encode: every(['av1', 'vp8']) }), settings()))).toMatchObject({ codec: 'vp8' });
    expect(plan(planFor(phone({ encode: every(['av1']) }), settings()))).toMatchObject({ codec: 'av1' });
  });
  it('uses WebM when only the sound can’t go in an MP4', () => {
    const opus: AudioInfo = { codec: 'opus', channels: 2, bitrate: 96_000, encode: ['opus'] };
    expect(plan(planFor(phone({ audio: opus }), settings()))).toMatchObject({ container: 'webm', audio: { mode: 'copy', codec: 'opus' } });
    expect(plan(planFor(phone({ audio: opus }), settings({ keepAudio: false })))).toMatchObject({ container: 'mp4', audio: { mode: 'none' } });
  });
  it('checks what can be encoded at the size that is picked', () => {
    const p = phone({ encode: { ...every([]), '720': ['avc'] } });
    expect(planFor(p, settings()).problem).toBe('noEncoder');
    expect(plan(planFor(p, settings({ cap: '720' })))).toMatchObject({ width: 1280, height: 720, codec: 'avc' });
  });
  it('says why nothing can be done', () => {
    expect(planFor(phone({ webCodecs: false }), settings()).problem).toBe('noWebCodecs');
    expect(planFor(phone({ decode: false }), settings()).problem).toBe('noDecoder');
    expect(planFor(phone({ audio: { codec: 'dts', channels: 6, bitrate: 768_000, encode: [] } }), settings()).problem).toBe('audio');
    expect(planFor(phone(), settings({ goal: 'target', target: 120_000_000 })).problem).toBe('already');
    expect(planFor(phone({ duration: 7200 }), settings({ goal: 'target', target: 10_000_000 })).problem).toBe('tooSmall');
  });
});

describe('planFor: sound', () => {
  const loud: AudioInfo = { ...aac, bitrate: 256_000 };
  const audio = (a: AudioInfo, s: Partial<Settings> = {}) => plan(planFor(phone({ audio: a }), settings(s))).audio;
  it('copies small sound and re-encodes large sound when it can', () => {
    expect(audio({ ...aac, bitrate: 110_000 })).toEqual({ mode: 'copy', codec: 'aac', bitrate: 110_000 });
    expect(audio(loud)).toEqual({ mode: 'encode', codec: 'aac', bitrate: 96_000 });
    expect(audio(loud, { goal: 'high' })).toEqual({ mode: 'encode', codec: 'aac', bitrate: 160_000 });
    expect(audio({ ...loud, encode: [] })).toEqual({ mode: 'copy', codec: 'aac', bitrate: 256_000 });
  });
  it('gives mono less, and none when there is none', () => {
    const p = phone({ encode: every(['vp8']), audio: { ...loud, channels: 1 } });
    expect(plan(planFor(p, settings({ goal: 'small' }))).audio).toEqual({ mode: 'encode', codec: 'opus', bitrate: 38_400 });
    expect(plan(planFor(phone({ audio: null }), settings())).audio).toEqual({ mode: 'none' });
  });
});

describe('planFor: how small', () => {
  const at = (over: Partial<Settings>, p = phone()) => plan(planFor(p, settings(over)));
  it('orders the presets, all below the original', () => {
    const [small, balanced, high] = (['small', 'balanced', 'high'] as const).map((goal) => at({ goal }).estimate);
    expect(small).toBeLessThan(balanced!);
    expect(balanced).toBeLessThan(high!);
    expect(high).toBeLessThan(120_000_000 * 0.6);
  });
  it('shrinks a video that is already small too, and lower sizes shrink it more', () => {
    const p = phone({ bytes: 12_000_000 });
    expect(at({ goal: 'high' }, p).estimate).toBeLessThan(12_000_000);
    expect(at({ cap: '480' }, p).estimate).toBeLessThan(at({}, p).estimate);
  });
  it('fits a target size, with room to spare, and says when that will look bad', () => {
    const p = at({ goal: 'target' });
    expect(p.estimate).toBeLessThan(25_000_000);
    expect(p.estimate).toBeGreaterThan(23_000_000);
    expect(p).toMatchObject({ target: 25_000_000, warning: null });
    expect(at({ goal: 'target', target: 6_000_000 }).warning).toBe('blurry');
    expect(at({ goal: 'target', target: 6_000_000, cap: '480' }).warning).toBeNull();
  });
  it('warns when the result probably won’t be smaller', () => {
    expect(at({}, phone({ bytes: 1_000_000, audio: null })).warning).toBe('notSmaller');
  });
});

describe('nextRate', () => {
  const p = phone();
  const target = plan(planFor(p, settings({ goal: 'target' })));
  const go = (bytes: number, bitrate = target.bitrate) => ({ bytes, bitrate });
  it('goes lower when the target was missed, by as much as it was missed', () => {
    expect(nextRate(target, p, [go(24_900_000)])).toBeNull();
    expect(nextRate(target, p, [go(26_000_000)])).toBeLessThan(target.bitrate);
    expect(nextRate(target, p, [go(50_000_000)])).toBeLessThan(target.bitrate * 0.5);
  });
  it('goes again for a preset only when the result isn’t smaller than the original', () => {
    const balanced = plan(planFor(p, settings()));
    expect(nextRate(balanced, p, [go(90_000_000)])).toBeNull();
    expect(nextRate(balanced, p, [go(120_000_000)])).toBeLessThan(target.bitrate * 0.3);
  });
  it('stops when the encoder doesn’t get smaller, after three goes, or with nothing left', () => {
    expect(nextRate(target, p, [go(50_000_000), go(49_000_000)])).toBeNull();
    expect(nextRate(target, p, [go(50_000_000), go(30_000_000)])).not.toBeNull();
    expect(nextRate(target, p, [go(90_000_000), go(50_000_000), go(30_000_000)])).toBeNull();
    expect(nextRate(target, p, [go(50_000_000, 1500)])).toBeNull();
  });
});

describe('labels and errors', () => {
  it('names the result after the original, with the new file type', () => {
    expect(outputName('holiday.MOV', 'mp4')).toBe('holiday-compressed.mp4');
    expect(outputName('ছুটি.v2.mkv', 'webm')).toBe('ছুটি.v2-compressed.webm');
    expect(outputName('clip', 'mp4')).toBe('clip-compressed.mp4');
  });
  it('reads its own errors back from the worker', () => {
    expect(compressError(new WorkerError('CompressError', '', 'notSmaller', { bytes: 12 }))).toEqual({ code: 'notSmaller', bytes: 12 });
    expect(compressError(new WorkerError('CompressError', '', 'encode'))).toEqual({ code: 'encode', bytes: 0 });
    expect(compressError(new WorkerError('RangeError', ''))).toBeNull();
    expect(compressError(new Error('x'))).toBeNull();
  });
  it('marks results out of date when the file would differ', () => {
    const key = (s: Partial<Settings>) => runKeyOf(planFor(phone(), settings(s)));
    expect(key({})).not.toBe(key({ goal: 'small' }));
    expect(key({})).toBe(key({ target: 1 }));
    expect(runKeyOf(null)).toBe(runKeyOf({ problem: 'audio' }));
  });
});
