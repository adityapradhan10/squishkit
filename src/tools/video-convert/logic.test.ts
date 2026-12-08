import { describe, expect, it } from 'vitest';
import { WorkerError } from '../../lib/worker-rpc';
import { blockedLines, factsOf, resultNote, summaryOf, tracksOf } from './describe';
import en from './i18n/en';
import { convertError, isCommonAvc, outputName, soundShape, type AudioInfo, type Container, type Probe, type VideoInfo } from './logic';
import { choose, losesSound, pictureRate, planFor, runKeyOf, type Plan, type Settings } from './plan';

const video = (v: Partial<VideoInfo> = {}): VideoInfo => ({
  type: 'video', id: 1, codec: 'avc', bitrate: 4_000_000, decode: true, width: 1920, height: 1080, frameRate: 30,
  common: true, turned: false, hidden: 0, hdr: false, transparent: false, encode: ['avc', 'vp9', 'vp8', 'av1'], ...v,
});
const audio = (a: Partial<AudioInfo> = {}): AudioInfo => ({
  type: 'audio', id: 2, codec: 'aac', bitrate: 128_000, decode: true, channels: 2, sampleRate: 48_000, encode: ['aac', 'opus', 'pcm-s16'], ...a,
});
const probe = (container: Container, v = video(), sounds: readonly AudioInfo[] = [audio()], rest: Partial<Probe> = {}): Probe => ({
  container, bytes: 5_000_000, duration: 10, webCodecs: true, video: v, tracks: [v, ...sounds],
  extras: { subtitles: 0, chapters: false, data: false, attachments: false }, ...rest,
});
const none: Settings = { container: null, mode: null };
/** "copy copy", "avc drop"…: what happens to each track. */
const gist = (plan: Plan | undefined) => plan?.tracks.map((t) => (t.action === 'encode' ? t.codec : t.action)).join(' ');
const webm = probe('webm', video({ codec: 'vp9', common: false }), [audio({ codec: 'opus' })]);

describe('planFor', () => {
  it('copies what the format can hold', () => {
    expect(planFor(probe('mov'), 'mp4', 'keep').plan).toMatchObject({ tracks: [{ action: 'copy' }, { action: 'copy' }], notes: [] });
    expect(gist(planFor(probe('mp4'), 'mkv', 'keep').plan)).toBe('copy copy');
    expect(gist(planFor(webm, 'mp4', 'keep').plan)).toBe('copy copy');
  });
  it('re-encodes only the tracks that don’t fit', () => {
    expect(gist(planFor(probe('mov', video(), [audio({ codec: 'pcm-s16' })]), 'mp4', 'keep').plan)).toBe('copy aac');
    expect(gist(planFor(probe('mp4'), 'webm', 'keep').plan)).toBe('vp9 opus');
    expect(gist(planFor(webm, 'mov', 'keep').plan)).toBe('avc aac');
    expect(gist(planFor(probe('webm', video({ codec: 'vp8', encode: ['vp9'] }), [audio({ codec: 'vorbis', encode: ['opus'] })]), 'mp4', 'keep').plan)).toBe('vp9 opus');
  });
  it('makes H.264 and AAC when asked for the most compatible file', () => {
    expect(gist(planFor(webm, 'mp4', 'wide').plan)).toBe('avc aac');
    expect(gist(planFor(probe('mkv', video({ common: false })), 'mp4', 'wide').plan)).toBe('avc copy');
    expect(planFor(probe('webm', video({ codec: 'vp9', encode: ['vp9'] })), 'mp4', 'wide').problem).toBe('noEncoder');
    const noAac = planFor(probe('mkv', video(), [audio({ codec: 'opus', encode: ['opus'] })]), 'mp4', 'wide').plan;
    expect(gist(noAac)).toBe('copy copy');
    expect(noAac!.notes).toEqual(['noAac']);
  });
  it('warns where the copied codecs don’t play everywhere', () => {
    expect(planFor(webm, 'mp4', 'keep').plan!.notes).toEqual(['narrow']);
    expect(planFor(webm, 'mkv', 'keep').plan!.notes).toEqual([]);
    expect(planFor(probe('webm', video({ codec: 'vp8', encode: ['vp9'] }), []), 'mp4', 'keep').plan!.notes).toEqual(['narrow']);
  });
  it('redraws what WebM and MKV can’t store, and says so', () => {
    for (const [v, note] of [[video({ turned: true }), 'turned'], [video({ hidden: 0.5 }), 'hidden']] as const) {
      expect(gist(planFor(probe('mp4', v), 'mov', 'keep').plan)).toBe('copy copy');
      const plan = planFor(probe('mp4', v), 'mkv', 'keep').plan;
      expect(gist(plan)).toBe('avc copy');
      expect(plan!.notes).toEqual([note]);
    }
  });
  it('says when HDR, transparency or surround sound is lost', () => {
    const p = probe('webm', video({ codec: 'vp9', hdr: true, transparent: true }), [audio({ codec: 'opus', channels: 6 })]);
    expect(planFor(p, 'mp4', 'wide').plan!.notes).toEqual(['hdr', 'transparent', 'stereo']);
    expect(planFor(p, 'mkv', 'keep').plan!.notes).toEqual([]);
  });
  it('drops sound it can’t handle, but never the main picture', () => {
    const ac3 = audio({ id: 3, codec: 'ac3', decode: false, encode: [] });
    expect(gist(planFor(probe('mkv', video(), [audio(), ac3]), 'mp4', 'keep').plan)).toBe('copy copy copy');
    const plan = planFor(probe('mkv', video(), [audio(), ac3]), 'webm', 'keep').plan!;
    expect(gist(plan)).toBe('vp9 opus drop');
    expect(plan.tracks[2]).toMatchObject({ reason: 'noDecoder' });
    expect(planFor(probe('mov', video({ codec: 'prores', decode: false, encode: [] })), 'mp4', 'keep').problem).toBe('noDecoder');
    expect(planFor(probe('mov', video({ codec: null, decode: false })), 'mkv', 'keep').problem).toBe('unknown');
    expect(planFor(probe('mp4', video({ decode: false }), [], { webCodecs: false }), 'webm', 'keep').problem).toBe('noWebCodecs');
  });
});

describe('choose', () => {
  it('starts with MP4, and offers no codec choice where there is none to make', () => {
    expect(choose(probe('mov'), none)).toMatchObject({ container: 'mp4', mode: 'keep', modes: null });
    expect(choose(webm, none)).toMatchObject({ container: 'mp4', mode: 'keep', modes: { keep: null, wide: null } });
  });
  it('turns an MP4 that already plays everywhere into a WebM, or a MOV where WebM can’t be made', () => {
    expect(choose(probe('mp4'), none)).toMatchObject({ container: 'webm', containers: { mp4: 'same', webm: null } });
    expect(choose(probe('mp4', video({ encode: [] })), none)).toMatchObject({ container: 'mov', containers: { webm: 'noEncoder' } });
  });
  it('keeps an H.265 MP4 an MP4, with H.264 where the browser can make it', () => {
    const hevc = (encode: VideoInfo['encode']) => probe('mp4', video({ codec: 'hevc', common: false, encode }));
    expect(choose(hevc(['avc']), none)).toMatchObject({ container: 'mp4', mode: 'wide', modes: { keep: 'same', wide: null } });
    expect(choose(hevc(['vp9']), none)).toMatchObject({ container: 'webm', containers: { mp4: 'noEncoder' } });
  });
  it('uses what was picked while it can, and changes the run key with it', () => {
    const a = choose(webm, { container: 'mp4', mode: 'wide' });
    expect(a).toMatchObject({ container: 'mp4', mode: 'wide' });
    expect(choose(webm, { container: 'webm', mode: null }).container).toBe('mp4');
    expect(runKeyOf(a)).not.toBe(runKeyOf(choose(webm, none)));
    expect(runKeyOf(null)).toBe('null');
  });
  it('doesn’t start with a format that would lose all the sound', () => {
    const p = probe('webm', video({ codec: 'vp9' }), [audio({ codec: 'vorbis', decode: false, encode: [] })]);
    expect(choose(p, none).container).toBe('mkv');
    expect(losesSound(choose(p, { container: 'mp4', mode: null }).planned.plan!)).toBe(true);
  });
  it('has no plan when nothing works', () => {
    expect(choose(probe('mov', video({ codec: null, decode: false })), none).planned.problem).toBe('unknown');
  });
});

describe('helpers', () => {
  it('picks a bitrate near the original’s, by codec, within what the picture can use', () => {
    expect(pictureRate(video(), 'avc')).toBe(5_000_000);
    expect(pictureRate(video({ codec: 'hevc' }), 'avc')).toBeGreaterThan(8_000_000);
    expect(pictureRate(video(), 'vp9')).toBe(3_500_000);
    expect(pictureRate(video({ codec: 'prores', bitrate: 200_000_000 }), 'avc')).toBeLessThan(20_000_000);
    expect(pictureRate(video({ width: 16, height: 16, bitrate: 10 }), 'avc')).toBe(50_000);
  });
  it('names the result', () => {
    expect(outputName('holiday.MOV', 'mp4')).toBe('holiday.mp4');
    expect(outputName('ছুটি.v2.mp4', 'mp4')).toBe('ছুটি.v2-converted.mp4');
    expect(outputName('clip', 'mkv')).toBe('clip.mkv');
  });
  it('tells common H.264 from 10-bit', () => {
    expect(isCommonAvc('avc1.64001f')).toBe(true);
    expect(isCommonAvc('avc1.6e001f')).toBe(false);
    expect(isCommonAvc(null)).toBe(false);
  });
  it('shapes re-encoded sound', () => {
    expect(soundShape({ channels: 6, sampleRate: 44_100 }, 'aac')).toEqual({ numberOfChannels: 2, sampleRate: 44_100 });
    expect(soundShape({ channels: 1, sampleRate: 44_100 }, 'opus')).toEqual({ numberOfChannels: 1, sampleRate: 48_000 });
    expect(soundShape({ channels: 6, sampleRate: 8000 }, 'pcm-s16')).toEqual({ numberOfChannels: 6, sampleRate: 8000 });
  });
  it('knows its own errors', () => {
    expect(convertError(new WorkerError('ConvertError', '', 'encode'))).toBe('encode');
    expect(convertError(new Error('x'))).toBeNull();
  });
});

describe('in words', () => {
  it('lists the file’s details', () => {
    const p = probe('mkv', video(), [audio(), audio({ codec: 'ac3' }), audio({ codec: null })]);
    expect(Object.fromEntries(factsOf(en, 'en', p))).toMatchObject({ Format: 'MKV', Size: '5 MB', Video: 'H.264', Audio: 'AAC, AC-3, & Unknown' });
    expect(Object.fromEntries(factsOf(en, 'en', probe('mkv', video(), [])))).toMatchObject({ Audio: 'None' });
  });
  it('says what happens to each track, and what is lost', () => {
    const extras = { subtitles: 2, chapters: true, data: true, attachments: true };
    const p = probe('mkv', video(), [audio({ codec: 'opus' }), audio({ id: 3, codec: 'truehd', decode: false })], { extras });
    const plan = planFor(p, 'mp4', 'wide').plan!;
    expect(tracksOf(en, 'en', { plan, probe: p })).toEqual([
      ['Video', 'H.264, copied'],
      ['Audio 1', 'Opus → AAC, re-encoded'],
      ['Audio 2', 'TrueHD, not kept'],
      [en.subtitles, 'Not kept'],
      [en.chapters, 'Not kept'],
      [en.data, 'Not kept'],
      [en.attachments, 'Not kept'],
    ]);
    expect(summaryOf(en, plan)).toBe(en.summary.sound);
    expect(losesSound(plan)).toBe(false);
    expect(resultNote(plan)).toBe('MP4 · H.264 · AAC');
  });
  it('sums up', () => {
    expect(summaryOf(en, planFor(probe('mov'), 'mp4', 'keep').plan!)).toBe(en.summary.copy);
    expect(summaryOf(en, planFor(probe('mov'), 'webm', 'keep').plan!)).toBe(en.summary.encode);
    expect(losesSound(planFor(probe('mkv', video(), [audio({ codec: 'dts', decode: false })]), 'mp4', 'keep').plan!)).toBe(true);
  });
  it('gives each reason once', () => {
    expect(blockedLines(en, 'en', [['MP4', 'same'], ['WebM', 'noEncoder'], ['MOV', 'noEncoder'], ['MKV', null]])).toEqual([
      'MP4: your video already is this, so nothing would change.',
      'WebM & MOV: this browser can’t encode the video codec it needs at this resolution.',
    ]);
  });
});
