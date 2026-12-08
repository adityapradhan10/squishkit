/**
 * Runs the real Mediabunny code on the fixtures. Node has no WebCodecs, so what needs a browser
 * decoder (AAC, Opus) is checked in the browser tests; here: reading, copying, and re-encoding the
 * uncompressed PCM fixture (which Mediabunny decodes itself), including through the LAME encoder.
 */
import { readFileSync } from 'node:fs';
import { ALL_FORMATS, BlobSource, Input } from 'mediabunny';
import { describe, expect, it } from 'vitest';
import { ExtractError, type Target } from './logic';
import { extract, probe } from './media';

const blob = (name: string) => new Blob([readFileSync(new URL(`./fixtures/${name}`, import.meta.url))]);
let n = 0;
const key = () => `k${++n}`;

async function inspect(b: Blob) {
  const input = new Input({ source: new BlobSource(b), formats: ALL_FORMATS });
  const audio = await input.getPrimaryAudioTrack();
  return {
    mime: await input.getMimeType(),
    duration: await input.computeDuration(),
    codec: await audio?.getCodec(),
    channels: await audio?.getNumberOfChannels(),
    video: (await input.getPrimaryVideoTrack()) !== null,
  };
}

const code = (p: Promise<unknown>) =>
  p.then(
    () => null,
    (e: unknown) => (e instanceof ExtractError ? e.code : String(e)),
  );

const run = (name: string, target: Target, track = 1) => extract({ key: key(), file: blob(name), track, target, bitrate: 128 }, () => {});

describe('probe', () => {
  it.each([
    ['clip.mp4', 'aac', 'm4a', 3],
    ['clip.webm', 'opus', 'opus', 3],
    ['mp3.mkv', 'mp3', 'mp3', 3],
    ['audio-only.mp4', 'aac', 'm4a', 3],
    ['pcm.mov', 'pcm-s16', 'wav', 0.5],
  ] as const)('reads the audio of %s', async (name, codec, copy, seconds) => {
    const p = await probe(key(), blob(name));
    expect(p.tracks).toHaveLength(1);
    expect(p.tracks[0]).toMatchObject({ number: 1, codec, copy, channels: 1 });
    expect(p.tracks[0]!.duration).toBeCloseTo(seconds, 1);
    // No WebCodecs in Node: only what Mediabunny decodes itself can be decoded, and nothing encoded.
    expect(p.tracks[0]!.decode).toBe(codec.startsWith('pcm'));
    expect(p.encoders).toEqual({ aac: false, opus: false });
  });

  it('lists every audio track, with its language', async () => {
    const p = await probe(key(), blob('two-tracks.mkv'));
    expect(p.tracks.map((t) => [t.number, t.codec, t.language])).toEqual([
      [1, 'aac', 'eng'],
      [2, 'opus', 'spa'],
    ]);
  });

  it('explains files it can’t use', async () => {
    expect(await code(probe(key(), blob('silent.mp4')))).toBe('noAudio');
    expect(await code(probe(key(), blob('corrupt.mp4')))).toBe('unreadable');
    expect(await code(probe(key(), new Blob([new Uint8Array(64)])))).toBe('unreadable');
  });
});

describe('copy', () => {
  it.each([
    ['clip.mp4', 'm4a', 'audio/mp4', 'aac'],
    ['clip.webm', 'opus', 'audio/ogg', 'opus'],
    ['mp3.mkv', 'mp3', 'audio/mpeg', 'mp3'],
    ['audio-only.mp4', 'm4a', 'audio/mp4', 'aac'],
    ['pcm.mov', 'wav', 'audio/wav', 'pcm-s16'],
  ] as const)('copies the sound of %s into %s without re-encoding', async (name, kind, mime, codec) => {
    const progress: number[] = [];
    const r = await extract({ key: key(), file: blob(name), track: 1, target: 'copy', bitrate: 192 }, (p) => progress.push(p));
    expect(r).toMatchObject({ kind, codec });
    expect(r.blob.type).toBe(mime);
    expect(progress.length).toBeGreaterThan(0);
    const out = await inspect(r.blob);
    expect(out).toMatchObject({ codec, video: false });
    expect(out.duration).toBeGreaterThan(name === 'pcm.mov' ? 0.45 : 2.9);
    expect(out.duration).toBeLessThan(name === 'pcm.mov' ? 0.7 : 3.2);
  });

  it('takes the track that was asked for and only that one', async () => {
    const second = await inspect((await run('two-tracks.mkv', 'copy', 2)).blob);
    expect(second.codec).toBe('opus');
    const first = await inspect((await run('two-tracks.mkv', 'copy', 1)).blob);
    expect(first.codec).toBe('aac');
  });

  it('explains what it can’t extract', async () => {
    expect(await code(run('silent.mp4', 'copy'))).toBe('noAudio');
    expect(await code(run('corrupt.mp4', 'copy'))).toBe('unreadable');
    expect(await code(run('clip.mp4', 'copy', 9))).toBe('unreadable');
  });
});

describe('re-encode', () => {
  it('writes WAV from uncompressed sound', async () => {
    const r = await run('pcm.mov', 'wav');
    expect(r).toMatchObject({ kind: 'wav', codec: 'pcm-s16' });
    expect(await inspect(r.blob)).toMatchObject({ codec: 'pcm-s16', channels: 1, video: false });
  });

  it('writes MP3 with LAME, loaded only for this', async () => {
    const r = await run('pcm.mov', 'mp3');
    expect(r).toMatchObject({ kind: 'mp3', codec: 'mp3' });
    expect(r.blob.type).toBe('audio/mpeg');
    const out = await inspect(r.blob);
    expect(out.codec).toBe('mp3');
    expect(out.duration).toBeGreaterThan(0.45);
    expect(out.duration).toBeLessThan(0.7);
  }, 30_000);

  it('follows the bitrate that was picked', async () => {
    const at = async (bitrate: 128 | 320) => (await extract({ key: key(), file: blob('pcm.mov'), track: 1, target: 'mp3', bitrate }, () => {})).blob.size;
    const [low, high] = [await at(128), await at(320)];
    // Half a second of sound: about 8 kB at 128 kbps and 20 kB at 320 kbps.
    expect(low).toBeGreaterThan(6_000);
    expect(low).toBeLessThan(11_000);
    expect(high).toBeGreaterThan(17_000);
    expect(high).toBeLessThan(24_000);
  }, 30_000);

  it('reports a re-encode it can’t do as an encode failure', async () => {
    // Node has no AudioDecoder, so AAC can't be decoded to re-encode.
    expect(await code(run('clip.mp4', 'wav'))).toBe('encode');
  });
});
