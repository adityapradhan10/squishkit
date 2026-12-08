/**
 * Runs the real Mediabunny code on the fixtures. Node has no WebCodecs, so what needs a browser's
 * decoder or encoder is checked in the browser tests; here: reading, copying, and encoding
 * uncompressed sound to WAV, MP3 (LAME) and FLAC (libFLAC).
 */
import { readFileSync } from 'node:fs';
import { ALL_FORMATS, BlobSource, Input } from 'mediabunny';
import { describe, expect, it } from 'vitest';
import { ConvertError, type Settings } from './logic';
import { convert, probe, tidyTags } from './media';

const blob = (name: string) => new Blob([readFileSync(new URL(`./fixtures/${name}`, import.meta.url))]);
const run = (name: string | Blob, over: Partial<Settings>) =>
  convert(
    { file: typeof name === 'string' ? blob(name) : name, settings: { target: 'mp3', bitrate: 128, shrink: false, ...over } },
    () => {},
  );
const code = (p: Promise<unknown>) =>
  p.then(
    () => null,
    (e: unknown) => (e instanceof ConvertError ? e.code : String(e)),
  );

async function inspect(b: Blob) {
  const input = new Input({ source: new BlobSource(b), formats: ALL_FORMATS });
  const audio = (await input.getPrimaryAudioTrack())!;
  return {
    mime: (await input.getFormat()).mimeType,
    tracks: (await input.getTracks()).length,
    codec: await audio.getCodec(),
    channels: await audio.getNumberOfChannels(),
    rate: await audio.getSampleRate(),
    duration: await input.computeDuration(),
    tags: await input.getMetadataTags(),
  };
}

describe('probe', () => {
  it.each([
    ['tagged.m4a', { container: 'M4A', codec: 'aac', channels: 2, sampleRate: 44_100, tags: true }, 1],
    ['voice.m4a', { container: 'M4A', codec: 'aac', channels: 1, sampleRate: 16_000, tags: false }, 1],
    ['tagged.mp3', { container: 'MP3', codec: 'mp3', channels: 2, sampleRate: 44_100, tags: true }, 1],
    ['plain.mp3', { container: 'MP3', codec: 'mp3', channels: 1, sampleRate: 22_050, tags: false }, 1],
    ['song.flac', { container: 'FLAC', codec: 'flac', bits: 16 }, 0.25],
    ['hires.flac', { container: 'FLAC', codec: 'flac', bits: 24, sampleRate: 96_000 }, 0.1],
    ['sound.wav', { container: 'WAV', codec: 'pcm-s16', bits: 16, decode: true }, 0.5],
    ['surround.wav', { container: 'WAV', channels: 6 }, 0.05],
    ['voice.opus', { container: 'Ogg', codec: 'opus', channels: 1 }, 1],
    ['music.ogg', { container: 'Ogg', codec: 'vorbis' }, 1],
    ['raw.aac', { container: 'AAC', codec: 'aac', channels: 1 }, 1],
    ['clip.mp4', { container: 'MP4', codec: 'aac', sampleRate: 44_100, video: true, tracks: 3 }, 0.5],
  ] as const)('reads %s', async (name, facts, seconds) => {
    const info = await probe(blob(name));
    expect(info).toMatchObject(facts);
    expect(Math.abs(info.duration - seconds)).toBeLessThan(0.1);
  });
  it('finds the bitrate, without the cover', async () => {
    expect((await probe(blob('tagged.mp3'))).bitrate).toBeGreaterThan(300);
    expect((await probe(blob('tagged.mp3'))).bitrate).toBeLessThan(340);
    expect((await probe(blob('plain.mp3'))).bitrate).toBeLessThan(70);
  });
  it('explains files it can’t use', async () => {
    expect(await code(probe(blob('silent.mp4')))).toBe('noAudio');
    expect(await code(probe(blob('corrupt.mp3')))).toBe('unreadable');
    expect(await code(run('corrupt.mp3', {}))).toBe('unreadable');
  });
});

describe('without re-encoding', () => {
  it('keeps a file that already is the format, byte for byte', async () => {
    const { blob: out, plan } = await run('tagged.mp3', {});
    expect(plan.action).toBe('keep');
    expect(out.type).toBe('audio/mpeg');
    expect(new Uint8Array(await out.arrayBuffer())).toEqual(new Uint8Array(await blob('tagged.mp3').arrayBuffer()));
  });
  it('moves raw AAC, and a video’s main sound, into M4A', async () => {
    for (const [name, seconds] of [
      ['raw.aac', 1],
      ['clip.mp4', 0.5],
    ] as const) {
      const { blob: out, plan } = await run(name, { target: 'aac' });
      expect(plan.action).toBe('copy');
      const after = await inspect(out);
      expect(after).toMatchObject({ mime: 'video/mp4', tracks: 1, codec: 'aac', channels: 1, rate: 44_100 });
      expect(Math.abs(after.duration - seconds)).toBeLessThan(0.1);
    }
  });
});

describe('encoding', () => {
  it.each([
    ['mp3', { mime: 'audio/mpeg', codec: 'mp3', rate: 32_000, channels: 1 }],
    ['flac', { mime: 'audio/flac', codec: 'flac', rate: 32_000, channels: 1 }],
  ] as const)(
    'makes %s from WAV',
    async (target, facts) => {
      const after = await inspect((await run('sound.wav', { target })).blob);
      expect(after).toMatchObject(facts);
      expect(Math.abs(after.duration - 0.5)).toBeLessThan(0.1);
    },
    30_000,
  );
  it('keeps 16-bit sound at 16 bits in FLAC, with every channel, and mixes MP3 down to stereo', async () => {
    const flac = (await run('surround.wav', { target: 'flac' })).blob;
    expect(await probe(flac)).toMatchObject({ codec: 'flac', bits: 16, channels: 6, sampleRate: 48_000 });
    expect(await probe((await run('surround.wav', {})).blob)).toMatchObject({ codec: 'mp3', channels: 2 });
  }, 30_000);
  it('says what Node (a browser without codecs) can’t do', async () => {
    expect(await code(run('tagged.m4a', {}))).toBe('noDecoder');
    expect(await code(run('sound.wav', { target: 'aac' }))).toBe('noEncoder');
  });
});

describe('tidyTags', () => {
  const image = (kind: 'unknown' | 'coverFront', mimeType = 'image/png') => ({ data: new Uint8Array(1), kind, mimeType });
  it('makes sure one picture is the front cover, with a proper type', () => {
    expect(tidyTags({ title: 'x' })).toEqual({ title: 'x' });
    expect(tidyTags({ images: [image('unknown', 'image/jpg'), image('unknown')] }).images).toMatchObject([
      { kind: 'coverFront', mimeType: 'image/jpeg' },
      { kind: 'unknown' },
    ]);
    expect(tidyTags({ images: [image('unknown'), image('coverFront')] }).images).toMatchObject([
      { kind: 'unknown' },
      { kind: 'coverFront' },
    ]);
  });
});
