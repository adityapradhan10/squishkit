import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { sniffBytes } from '../../lib/sniff';
import { WorkerError } from '../../lib/worker-rpc';
import manifest from './manifest';
import {
  choose,
  codecLabel,
  copyKind,
  effectiveTarget,
  extractErrorCode,
  formatBitrate,
  isLossy,
  kindFor,
  languageLabel,
  offReason,
  outputName,
  pickTrack,
  runKeyOf,
  supportFor,
  type Kind,
  type TrackInfo,
} from './logic';

const fixture = (name: string) => new Uint8Array(readFileSync(new URL(`./fixtures/${name}`, import.meta.url)));

const track = (over: Partial<TrackInfo> = {}): TrackInfo => ({ number: 1, codec: 'aac', channels: 2, sampleRate: 48000, duration: 3, language: null, copy: 'm4a', decode: true, ...over });
const both = { aac: true, opus: true };

describe('extract-audio: file types', () => {
  it.each([
    ['clip.mp4', 'video/mp4'],
    ['pcm.mov', 'video/quicktime'],
    ['clip.webm', 'video/webm'],
    ['two-tracks.mkv', 'video/x-matroska'],
    // Videos without sound and audio-only MP4s open too; the tool then says what's there.
    ['silent.mp4', 'video/mp4'],
    ['audio-only.mp4', 'video/mp4'],
  ] as const)('opens %s as %s', (name, kind) => {
    expect(sniffBytes(fixture(name))).toBe(kind);
    expect(manifest.accepts).toContain(kind);
  });
});

describe('copyKind', () => {
  const holds: Record<Kind, string[]> = { m4a: ['aac', 'mp3', 'opus'], mp3: ['mp3'], opus: ['opus'], ogg: ['opus', 'vorbis', 'flac'], flac: ['flac'], wav: ['pcm-s16'], mka: ['aac', 'ac3', 'dts', 'opus'] };
  const of = (codec: string | null) => copyKind(codec, (k) => holds[k]);
  it('picks the most natural file type for the codec', () => {
    expect(of('aac')).toBe('m4a');
    expect(of('mp3')).toBe('mp3');
    expect(of('opus')).toBe('opus');
    expect(of('vorbis')).toBe('ogg');
    expect(of('flac')).toBe('flac');
    expect(of('pcm-s16')).toBe('wav');
    expect(of('ac3')).toBe('mka');
    // Falls back to MP4 when Matroska can't hold it, and when the expected type can't hold this variant.
    expect(of('dts')).toBe('mka');
    expect(copyKind('pcm-s16be', (k) => (k === 'm4a' ? ['pcm-s16be'] : []))).toBe('m4a');
  });
  it('has none for a codec no file type holds, or an unknown codec', () => {
    expect(of('truehd')).toBeNull();
    expect(of(null)).toBeNull();
  });
});

describe('supportFor and effectiveTarget', () => {
  it('copies when there is a file type for it', () => {
    expect(supportFor('copy', track(), both)).toBe('ok');
    expect(supportFor('copy', track({ copy: null }), both)).toBe('noCopy');
  });
  it('re-encodes only what the browser can decode, and AAC and Opus only where it can encode them', () => {
    expect(supportFor('wav', track(), undefined)).toBe('ok');
    expect(supportFor('mp3', track(), undefined)).toBe('ok');
    expect(supportFor('wav', track({ decode: false }), both)).toBe('noDecoder');
    expect(supportFor('aac', track(), { aac: false, opus: true })).toBe('noEncoder');
    expect(supportFor('opus', track(), { aac: false, opus: true })).toBe('ok');
    expect(supportFor('copy', undefined, both)).toBe('noDecoder');
  });
  it('falls back from a target that doesn’t work to one that does', () => {
    expect(effectiveTarget('aac', track(), { aac: false, opus: false })).toBe('copy');
    expect(effectiveTarget('mp3', track(), both)).toBe('mp3');
    expect(effectiveTarget('mp3', track({ copy: null, decode: false }), both)).toBe('copy');
    expect(effectiveTarget('opus', track({ copy: null }), { aac: false, opus: false })).toBe('wav');
  });
  it('names the first thing that is off', () => {
    expect(offReason(track(), both)).toBeNull();
    expect(offReason(track({ decode: false }), both)).toBe('noDecoder');
    expect(offReason(track({ copy: null }), both)).toBe('noCopy');
    expect(offReason(track(), { aac: true, opus: false })).toBe('noEncoder');
    expect(offReason(undefined, undefined)).toBe('noDecoder');
  });
});

describe('outputName and kindFor', () => {
  it('keeps the name and takes the new file type’s extension', () => {
    expect(outputName('holiday.MP4', 'm4a')).toBe('holiday.m4a');
    expect(outputName('ছুটি.mov', 'mp3')).toBe('ছুটি.mp3');
    expect(outputName('видео.webm', 'opus')).toBe('видео.opus');
    expect(outputName('video', 'wav')).toBe('video.wav');
    expect(outputName('.hidden', 'wav')).toBe('.hidden.wav');
    expect(outputName('a.b.c.mkv', 'mka')).toBe('a.b.c.mka');
  });
  it('writes the track’s own type for a copy and the target’s otherwise', () => {
    expect(kindFor('copy', track({ copy: 'opus' }))).toBe('opus');
    expect(kindFor('copy', track({ copy: null }))).toBeNull();
    expect(kindFor('mp3', track())).toBe('mp3');
    expect(kindFor('aac', track({ copy: 'mp3' }))).toBe('m4a');
  });
});

describe('labels', () => {
  it('writes codecs as people do', () => {
    expect(codecLabel('aac')).toBe('AAC');
    expect(codecLabel('eac3')).toBe('E-AC-3');
    expect(codecLabel('pcm-s24be')).toBe('PCM');
    expect(codecLabel('weird')).toBe('weird');
    expect(codecLabel(null)).toBeNull();
  });
  it('writes languages in the reader’s language, from two- or three-letter codes', () => {
    expect(languageLabel('eng', 'en')).toBe('English');
    expect(languageLabel('es', 'en')).toBe('Spanish');
    expect(languageLabel('spa', 'es')).toBe('español');
    expect(languageLabel('!!', 'en')).toBe('!!');
  });
  it('writes bitrates with Intl', () => {
    expect(formatBitrate(192, 'en')).toBe('192 kb/s');
    expect(formatBitrate(320, 'ar')).toContain('كيلوبت');
  });
});

describe('state helpers', () => {
  it('marks results out of date when the file would differ', () => {
    expect(runKeyOf('mp3', 1, 192)).not.toBe(runKeyOf('mp3', 1, 128));
    expect(runKeyOf('mp3', 1, 192)).not.toBe(runKeyOf('mp3', 2, 192));
    expect(runKeyOf('wav', 1, 192)).toBe(runKeyOf('wav', 1, 128));
    expect(runKeyOf('copy', 1, 192)).not.toBe(runKeyOf('wav', 1, 192));
    expect(isLossy('copy')).toBe(false);
    expect(isLossy('opus')).toBe(true);
  });
  it('picks the numbered track, or the first', () => {
    const tracks = [track({ number: 1 }), track({ number: 2 })];
    expect(pickTrack(tracks, 2)?.number).toBe(2);
    expect(pickTrack(tracks, 5)?.number).toBe(1);
    expect(pickTrack([], 1)).toBeUndefined();
  });
});

describe('choose', () => {
  const probe = { tracks: [track({ number: 1 }), track({ number: 2, codec: 'opus', duration: 5, copy: 'opus' })], encoders: both };
  it('follows the picked track and target', () => {
    expect(choose(probe, 2, 'wav')).toMatchObject({ number: 2, duration: 5, used: 'wav' });
  });
  it('falls back to the first track and a target that works, and to nothing before the file is read', () => {
    expect(choose(probe, 9, 'copy')).toMatchObject({ number: 1, duration: 3, used: 'copy' });
    expect(choose(undefined, 1, 'mp3')).toMatchObject({ number: 1, duration: 0, track: undefined });
  });
});

describe('extractErrorCode', () => {
  it('reads the code of an extract error from the worker', () => {
    expect(extractErrorCode(new WorkerError('ExtractError', 'noAudio', 'noAudio'))).toBe('noAudio');
    expect(extractErrorCode(new WorkerError('ExtractError', 'x'))).toBeNull();
    expect(extractErrorCode(new WorkerError('Other', 'x', 'noAudio'))).toBeNull();
    expect(extractErrorCode(new Error('x'))).toBeNull();
  });
});
