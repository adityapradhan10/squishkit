import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { sniffBytes } from '../../lib/sniff';
import { WorkerError } from '../../lib/worker-rpc';
import { blockedLines, factsOf, outcomeOf } from './describe';
import en from './i18n/en';
import {
  blockedTargets,
  errorCode,
  isLossyCodec,
  notesFor,
  outputName,
  panelState,
  pcmBits,
  planFor,
  runKeyOf,
  soundShape,
  type Info,
  type Settings,
} from './logic';
import manifest from './manifest';

const song: Info = {
  container: 'M4A',
  codec: 'aac',
  channels: 2,
  sampleRate: 44_100,
  bits: 16,
  duration: 200,
  bitrate: 256,
  tracks: 1,
  video: false,
  tags: true,
  decode: true,
  encode: { aac: 320, opus: 320 },
};
const info = (over: Partial<Info> = {}): Info => ({ ...song, ...over });
const mp3 = info({ container: 'MP3', codec: 'mp3', bitrate: 320 });
const wav = info({ container: 'WAV', codec: 'pcm-s16', bitrate: 1411, tags: false });
const set = (over: Partial<Settings> = {}): Settings => ({ target: 'mp3', bitrate: 192, shrink: false, ...over });

describe('audio-convert: file types', () => {
  it.each([
    ['tagged.m4a', 'audio/mp4'],
    ['voice.m4a', 'video/mp4'],
    ['tagged.mp3', 'audio/mpeg'],
    ['plain.mp3', 'audio/mpeg'],
    ['song.flac', 'audio/flac'],
    ['sound.wav', 'audio/wav'],
    ['voice.opus', 'audio/ogg'],
    ['music.ogg', 'audio/ogg'],
    ['raw.aac', 'audio/aac'],
    ['clip.mp4', 'video/mp4'],
  ] as const)('opens %s as %s', (name, kind) => {
    expect(sniffBytes(new Uint8Array(readFileSync(new URL(`./fixtures/${name}`, import.meta.url))).subarray(0, 1024))).toBe(kind);
    expect(manifest.accepts).toContain(kind);
  });
});

describe('planFor', () => {
  it('encodes what isn’t the format yet', () => {
    expect(planFor(song, set())).toEqual({ action: 'encode', codec: 'mp3', channels: 2, sampleRate: 44_100, bitrate: 192 });
    expect(planFor(song, set({ target: 'wav' }))).toEqual({
      action: 'encode',
      codec: 'pcm-s16',
      channels: 2,
      sampleRate: 44_100,
      bitrate: null,
    });
    expect(planFor(song, set({ target: 'opus' }))).toMatchObject({ codec: 'opus', sampleRate: 48_000 });
    expect(planFor(wav, set({ target: 'aac', bitrate: 320 }))).toMatchObject({ codec: 'aac', sampleRate: 44_100, bitrate: 320 });
  });
  it('keeps a file that already is the format, and copies sound out of another kind of file', () => {
    expect(planFor(mp3, set())).toEqual({ action: 'keep' });
    expect(planFor(song, set({ target: 'aac' }))).toEqual({ action: 'keep' });
    expect(planFor(info({ container: 'AAC' }), set({ target: 'aac' }))).toEqual({ action: 'copy' });
    expect(planFor(info({ container: 'MP4', video: true, tracks: 2 }), set({ target: 'aac' }))).toEqual({ action: 'copy' });
    expect(planFor(info({ container: 'WebM', codec: 'opus' }), set({ target: 'opus' }))).toEqual({ action: 'copy' });
    expect(planFor(info({ container: 'WAV', codec: 'pcm-f32', bits: 32 }), set({ target: 'wav' }))).toEqual({ action: 'keep' });
    // Copying needs no decoder.
    expect(planFor(info({ decode: false }), set({ target: 'aac' }))).toEqual({ action: 'keep' });
  });
  it('re-encodes the same format only when asked, and only when that saves something', () => {
    expect(planFor(mp3, set({ shrink: true }))).toMatchObject({ action: 'encode', bitrate: 192 });
    expect(planFor(mp3, set({ shrink: true, bitrate: 320 }))).toEqual({ action: 'keep' });
    expect(planFor(info({ container: 'FLAC', codec: 'flac' }), set({ target: 'flac', shrink: true }))).toEqual({ action: 'keep' });
  });
  it('keeps the depth of lossless sound', () => {
    const codec = (over: Partial<Info>) => planFor(info(over), set({ target: 'wav' }));
    expect(codec({ codec: 'flac', bits: 24 })).toMatchObject({ codec: 'pcm-s24' });
    expect(codec({ codec: 'pcm-s16be' })).toMatchObject({ codec: 'pcm-s16' });
    expect(codec({ codec: 'pcm-s32be', bits: 32 })).toMatchObject({ codec: 'pcm-s32' });
    expect(codec({ codec: 'pcm-f32be', bits: 32 })).toMatchObject({ codec: 'pcm-f32' });
    expect(codec({ codec: 'ulaw' })).toMatchObject({ codec: 'pcm-s16' });
  });
  it('stays within what each format allows', () => {
    expect(planFor(info({ sampleRate: 22_050 }), set())).toMatchObject({ sampleRate: 22_050, bitrate: 160 });
    expect(planFor(info({ sampleRate: 8000 }), set())).toMatchObject({ sampleRate: 8000, bitrate: 64 });
    expect(planFor(info({ encode: { aac: 192, opus: 0 }, codec: 'mp3' }), set({ target: 'aac', bitrate: 320 }))).toMatchObject({
      bitrate: 192,
    });
    expect(soundShape({ channels: 6, sampleRate: 96_000 }, 'mp3')).toEqual({ channels: 2, sampleRate: 48_000 });
    expect(soundShape({ channels: 2, sampleRate: 88_200 }, 'mp3').sampleRate).toBe(44_100);
    expect(soundShape({ channels: 6, sampleRate: 96_000 }, 'flac')).toEqual({ channels: 6, sampleRate: 96_000 });
    expect(soundShape({ channels: 1, sampleRate: 11_025 }, 'flac').sampleRate).toBe(16_000);
    expect(soundShape({ channels: 2, sampleRate: 352_800 }, 'flac').sampleRate).toBe(176_400);
    expect(soundShape({ channels: 2, sampleRate: 64_000 }, 'mp3').sampleRate).toBe(48_000);
    expect(soundShape({ channels: 2, sampleRate: 11_025 }, 'wav').sampleRate).toBe(11_025);
  });
  it('says why a file can’t be converted', () => {
    expect(planFor(info({ codec: null }), set())).toEqual({ action: 'off', problem: 'unknown' });
    expect(planFor(info({ decode: false }), set())).toEqual({ action: 'off', problem: 'noDecoder' });
    expect(planFor(info({ encode: { aac: 0, opus: 0 } }), set({ target: 'opus' }))).toEqual({ action: 'off', problem: 'noEncoder' });
    const book = info({ duration: 10 * 3600 });
    expect(planFor(book, set({ target: 'wav' }))).toEqual({ action: 'off', problem: 'tooLong' });
    expect(planFor(book, set())).toMatchObject({ action: 'encode' });
  });
});

describe('the panel', () => {
  const none = { encode: { aac: 0, opus: 0 } };
  it('turns a format off only when no file can become it', () => {
    expect(blockedTargets([], set())).toEqual({});
    expect(blockedTargets([{ ...wav, ...none }], set())).toEqual({ opus: 'noEncoder', aac: 'noEncoder' });
    expect(
      blockedTargets(
        [
          { ...wav, ...none },
          { ...song, ...none },
        ],
        set(),
      ),
    ).toEqual({ opus: 'noEncoder' });
    expect(blockedLines(en, 'en', { opus: 'noEncoder', aac: 'noEncoder', wav: 'tooLong' })).toEqual([
      `WAV: ${en.errors.tooLong}`,
      `Opus & AAC (M4A): ${en.errors.noEncoder}`,
    ]);
  });
  it('notes what matters for these files', () => {
    expect(notesFor([song], set())).toEqual(['tags']);
    expect(notesFor([song], set({ target: 'wav' }))).toEqual(['lossless', 'wavTags']);
    expect(notesFor([wav], set({ target: 'flac' }))).toEqual([]);
    expect(notesFor([info({ codec: 'pcm-f32', bits: 32, channels: 6, tags: false })], set({ target: 'flac' }))).toEqual(['depth']);
    expect(notesFor([info({ channels: 6, video: true, tracks: 2, tags: false })], set())).toEqual(['stereo', 'video']);
    expect(notesFor([mp3], set())).toEqual([]);
  });
  it('shows the quality only where it matters', () => {
    expect(panelState([], set())).toMatchObject({ bitrate: true, shrink: false, encodes: true });
    expect(panelState([mp3], set())).toMatchObject({ bitrate: false, shrink: true, encodes: false });
    expect(panelState([mp3], set({ shrink: true }))).toMatchObject({ bitrate: true, shrink: true, encodes: true });
    expect(panelState([song], set({ target: 'wav' }))).toMatchObject({ bitrate: false, shrink: false });
  });
});

describe('words', () => {
  it('describes a file', () => {
    expect(factsOf(en, 'en', song)).toEqual(['M4A (AAC)', 'Stereo', '44,100 Hz', '3:20', '256 kb/s']);
    expect(factsOf(en, 'en', info({ container: 'FLAC', codec: 'flac', bits: 24, channels: 6, duration: 1.25 }))).toEqual([
      'FLAC',
      '6 channels',
      '44,100 Hz',
      '0:01.3',
      '24-bit',
    ]);
    expect(factsOf(en, 'en', info({ codec: null }))[0]).toBe('M4A (unknown)');
  });
  it('describes what happens to it', () => {
    const says = (i: Info, s: Settings) => outcomeOf(en, 'en', { info: i, plan: planFor(i, s), target: s.target });
    expect(says(song, set())).toBe('Converted to MP3, 192 kb/s');
    expect(says(song, set({ target: 'opus' }))).toBe('Converted to Opus, 192 kb/s, 48,000 Hz');
    expect(says(mp3, set())).toBe('Already MP3, so it stays as it is');
    expect(says(info({ container: 'AAC' }), set({ target: 'aac' }))).toBe('Copied to AAC (M4A) without quality loss');
    expect(says(info({ decode: false }), set())).toBe(en.errors.noDecoder);
  });
});

describe('small helpers', () => {
  it('names the result', () => {
    expect(outputName('গান.M4A', 'mp3')).toBe('গান.mp3');
    expect(outputName('a.b.ogg', 'aac')).toBe('a.b.m4a');
    expect(outputName('.hidden', 'opus')).toBe('.hidden.opus');
  });
  it('knows codecs', () => {
    expect(['mp3', 'vorbis', 'ulaw'].every(isLossyCodec)).toBe(true);
    expect(['flac', 'pcm-s16', null].some(isLossyCodec)).toBe(false);
    expect(['pcm-s24be', 'pcm-f32', 'pcm-u8', 'mp3', null].map(pcmBits)).toEqual([24, 32, 8, 16, 16]);
  });
  it('marks results out of date when the files would differ', () => {
    expect(runKeyOf(set())).not.toBe(runKeyOf(set({ bitrate: 128 })));
    expect(runKeyOf(set())).not.toBe(runKeyOf(set({ shrink: true })));
    expect(runKeyOf(set({ target: 'wav' }))).toBe(runKeyOf(set({ target: 'wav', bitrate: 128 })));
  });
  it('reads the code of an error from the worker', () => {
    expect(errorCode(new WorkerError('ConvertError', 'x', 'noAudio'))).toBe('noAudio');
    expect(errorCode(new WorkerError('ConvertError', 'x'))).toBeNull();
    expect(errorCode(new Error('x'))).toBeNull();
  });
});
