/**
 * Runs the real Mediabunny code on the fixtures. Node has no WebCodecs, so reading files is checked
 * here and compressing them in the browser tests.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CompressError } from './logic';
import { compress, probe } from './media';
import { planFor } from './plan';

const blob = (name: string) => new Blob([readFileSync(new URL(`./fixtures/${name}`, import.meta.url))]);
let n = 0;
const key = () => `k${++n}`;
const code = (p: Promise<unknown>) =>
  p.then(
    () => null,
    (e: unknown) => (e instanceof CompressError ? e.code : String(e)),
  );

describe('probe', () => {
  it.each([
    ['wide.mp4', 640, 500, 'avc', 'aac'],
    ['wide.webm', 640, 500, 'vp8', 'opus'],
    ['clip.mov', 160, 120, 'avc', 'pcm-s16'],
    ['clip.mkv', 160, 120, 'avc', 'opus'],
  ] as const)('reads %s', async (name, width, height, codec, audio) => {
    const file = blob(name);
    const p = await probe(key(), file);
    expect(p).toMatchObject({ width, height, codec, bytes: file.size, webCodecs: false, decode: false, audio: { codec: audio, channels: 1, encode: [] } });
    expect(p.duration).toBeCloseTo(2, 1);
    expect(p.frameRate).toBeCloseTo(10, 0);
    expect(p.audio!.bitrate).toBeGreaterThan(5_000);
    expect(planFor(p, { goal: 'balanced', target: 0, cap: 'keep', keepAudio: true }).problem).toBe('noWebCodecs');
  });
  it('measures a turned video the way it is shown', async () => {
    expect(await probe(key(), blob('turned.mp4'))).toMatchObject({ width: 120, height: 162, audio: null });
  });
  it('explains files it can’t use', async () => {
    expect(await code(probe(key(), blob('audio-only.mp4')))).toBe('noVideo');
    expect(await code(probe(key(), blob('corrupt.mp4')))).toBe('unreadable');
    expect(await code(probe(key(), new Blob([new Uint8Array(64)])))).toBe('unreadable');
  });
});

describe('compress', () => {
  it('fails, and never drops a track silently, when the browser can’t encode', async () => {
    const file = blob('wide.mp4');
    const k = key();
    const p = { ...(await probe(k, file)), webCodecs: true, decode: true, encode: { keep: ['avc'], '1080': [], '720': [], '480': [] } } as const;
    const { plan } = planFor(p, { goal: 'balanced', target: 0, cap: 'keep', keepAudio: true });
    expect(await code(compress({ key: k, file, probe: p, plan: plan! }, () => {}))).toBe('encode');
  });
});
