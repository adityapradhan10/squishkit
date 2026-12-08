/**
 * Runs the real Mediabunny code on the fixtures. Node has no WebCodecs, so fast (copied) cuts are
 * checked here and exact (re-encoded) cuts in the browser tests.
 */
import { readFileSync } from 'node:fs';
import { ALL_FORMATS, BlobSource, Input } from 'mediabunny';
import { describe, expect, it } from 'vitest';
import { TrimError, type Container } from './logic';
import { keyframeAt, probe, trim } from './media';

const blob = (name: string) => new Blob([readFileSync(new URL(`./fixtures/${name}`, import.meta.url))]);
let n = 0;
const key = () => `k${++n}`;

async function inspect(b: Blob) {
  const input = new Input({ source: new BlobSource(b), formats: ALL_FORMATS });
  const video = await input.getPrimaryVideoTrack();
  return {
    mime: await input.getMimeType(),
    duration: await input.computeDuration(),
    videoStart: await video!.getFirstTimestamp(),
    audio: (await input.getPrimaryAudioTrack()) !== null,
  };
}

const code = (p: Promise<unknown>) =>
  p.then(
    () => null,
    (e: unknown) => (e instanceof TrimError ? e.code : String(e)),
  );

describe('probe', () => {
  it.each([
    ['clip.mp4', 'mp4'],
    ['clip.mov', 'mov'],
    ['clip.webm', 'webm'],
    ['clip.mkv', 'mkv'],
  ] as const)('reads %s', async (name, container) => {
    const p = await probe(key(), blob(name));
    expect(p.container).toBe(container);
    expect(p.duration).toBeCloseTo(4, 1);
    // No WebCodecs in Node, so exact cuts are reported as unavailable, not attempted.
    expect(p.exact).toBe('noWebCodecs');
  });
  it('explains files it can’t use', async () => {
    expect(await code(probe(key(), blob('audio-only.mp4')))).toBe('noVideo');
    expect(await code(probe(key(), blob('corrupt.mp4')))).toBe('unreadable');
    expect(await code(probe(key(), new Blob([new Uint8Array(64)])))).toBe('unreadable');
  });
});

describe('keyframeAt', () => {
  it('finds the keyframe at or before a time (one per second in the fixtures)', async () => {
    const k = key();
    const file = blob('clip.mp4');
    expect(await keyframeAt(k, file, 2.35)).toBeCloseTo(2, 3);
    expect(await keyframeAt(k, file, 3)).toBeCloseTo(3, 3);
    expect(await keyframeAt(k, file, 0.5)).toBeCloseTo(0, 3);
  });
});

describe('fast trim', () => {
  it.each([
    ['clip.mp4', 'mp4', 'video/mp4'],
    ['clip.mov', 'mov', 'video/quicktime'],
    ['clip.webm', 'webm', 'video/webm'],
    ['clip.mkv', 'mkv', 'video/x-matroska'],
  ] as const)('cuts %s at keyframes and keeps the container', async (name, container: Container, mime) => {
    const progress: number[] = [];
    const r = await trim({ key: key(), file: blob(name), start: 1.4, end: 3.2, mode: 'fast' }, (p) => progress.push(p));
    expect(r.container).toBe(container);
    expect(r.start).toBeCloseTo(1, 1);
    expect(r.end).toBe(3.2);
    expect(r.blob.type).toBe(mime);
    expect(progress.length).toBeGreaterThan(0);
    const out = await inspect(r.blob);
    expect(out.mime.startsWith(mime)).toBe(true);
    expect(out.videoStart).toBeCloseTo(0, 1);
    // From the keyframe at 1 s to 3.2 s, give or take a frame and an audio packet.
    expect(out.duration).toBeGreaterThan(2.1);
    expect(out.duration).toBeLessThan(2.4);
    expect(out.audio).toBe(true);
  });

  it('keeps the whole video when the range is all of it', async () => {
    const r = await trim({ key: key(), file: blob('clip.webm'), start: 0, end: 4, mode: 'fast' }, () => {});
    expect((await inspect(r.blob)).duration).toBeCloseTo(4, 1);
  });

  it('rejects ranges it can’t cut', async () => {
    const file = blob('clip.mp4');
    expect(await code(trim({ key: key(), file, start: 3, end: 2, mode: 'fast' }, () => {}))).toBe('order');
    expect(await code(trim({ key: key(), file, start: 0, end: 60, mode: 'fast' }, () => {}))).toBe('bounds');
    expect(await code(trim({ key: key(), file: blob('audio-only.mp4'), start: 0, end: 1, mode: 'fast' }, () => {}))).toBe('noVideo');
  });

  it('reports an exact cut as impossible without WebCodecs', async () => {
    expect(await code(trim({ key: key(), file: blob('clip.mp4'), start: 1, end: 2, mode: 'exact' }, () => {}))).toBe('encode');
  });
});
