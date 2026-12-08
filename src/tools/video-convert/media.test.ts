/**
 * Runs the real Mediabunny code on the fixtures. Node has no WebCodecs, so reading and copying are
 * checked here and re-encoding in the browser tests.
 */
import { ALL_FORMATS, BlobSource, Input } from 'mediabunny';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { findExtras } from './extras';
import { ConvertError, type Container } from './logic';
import { convert, probe } from './media';
import { planFor } from './plan';

const bytes = (name: string) => readFileSync(new URL(`./fixtures/${name}`, import.meta.url));
const blob = (name: string) => new Blob([bytes(name)]);
let n = 0;
const key = () => `k${++n}`;
const code = (p: Promise<unknown>) =>
  p.then(
    () => null,
    (e: unknown) => (e instanceof ConvertError ? e.code : String(e)),
  );

async function copy(name: string, container: Container) {
  const [k, file] = [key(), blob(name)];
  const p = await probe(k, file);
  return convert({ key: k, file, probe: p, plan: planFor(p, container, 'keep').plan! }, () => {});
}
const open = (file: Blob) => new Input({ source: new BlobSource(file), formats: ALL_FORMATS });

describe('probe', () => {
  it.each([
    ['clip.mp4', 'mp4', 'avc', 'aac'],
    ['clip.mov', 'mov', 'avc', 'pcm-s16'],
    ['clip.webm', 'webm', 'vp8', 'vorbis'],
    ['vp9.webm', 'webm', 'vp9', 'opus'],
    ['h265.mp4', 'mp4', 'hevc', 'aac'],
  ] as const)('reads %s', async (name, container, codec, sound) => {
    const p = await probe(key(), blob(name));
    expect(p).toMatchObject({ container, webCodecs: false, video: { codec, width: 160, height: 120, common: codec === 'avc', turned: false, hidden: 0, encode: [] } });
    expect(p.tracks[1]).toMatchObject({ type: 'audio', codec: sound });
    expect(p.extras).toEqual({ subtitles: 0, chapters: false, data: false, attachments: false });
    expect(p.duration).toBeCloseTo(1, 1);
    expect(p.video.bitrate).toBeGreaterThan(20_000);
  });
  it('notices rotation, a hidden start and 10-bit H.264', async () => {
    expect((await probe(key(), blob('turned.mp4'))).video).toMatchObject({ width: 120, height: 162, turned: true });
    expect((await probe(key(), blob('hidden.mp4'))).video.hidden).toBeCloseTo(0.5, 1);
    expect((await probe(key(), blob('tenbit.mkv'))).video).toMatchObject({ codec: 'avc', common: false });
  });
  it('explains files it can’t use', async () => {
    expect(await code(probe(key(), blob('audio-only.mp4')))).toBe('noVideo');
    expect(await code(probe(key(), blob('corrupt.mp4')))).toBe('unreadable');
    expect(await code(probe(key(), new Blob([new Uint8Array(64)])))).toBe('unreadable');
  });
});

describe('what else is in the file', () => {
  it('finds subtitles, chapters and attached files in an MKV', async () => {
    expect((await probe(key(), blob('full.mkv'))).extras).toEqual({ subtitles: 1, chapters: true, data: false, attachments: true });
  });

  const box = (type: string, ...parts: (string | number[] | Uint8Array)[]): Uint8Array => {
    const body = Buffer.concat(parts.map((x) => (typeof x === 'string' ? Buffer.from(x, 'latin1') : Buffer.from(x))));
    const head = Buffer.alloc(8, 0);
    head.writeUInt32BE(body.length + 8);
    head.write(type, 4, 'latin1');
    return Buffer.concat([head, body]);
  };
  const trak = (id: number, kind: string, ...more: Uint8Array[]) => box('trak', box('tkhd', [...Array<number>(12).fill(0), 0, 0, 0, id], Array<number>(8).fill(0)), box('mdia', box('hdlr', '\0\0\0\0\0\0\0\0', kind)), ...more);
  const iso = (...parts: Uint8Array[]) => findExtras(new Blob([Buffer.concat([box('ftyp', 'isom'), box('mdat', 'x'), box('moov', ...parts)])]), false);

  it('finds them in an MP4 or MOV, and tells chapter names from subtitles', async () => {
    const chapters = box('tref', box('chap', [0, 0, 0, 3]));
    expect(await iso(trak(1, 'vide', chapters), trak(2, 'soun'), trak(3, 'text'))).toEqual({ subtitles: 0, chapters: true, data: false });
    expect(await iso(trak(1, 'vide'), trak(2, 'sbtl'), trak(3, 'text'), trak(4, 'meta'))).toEqual({ subtitles: 2, chapters: false, data: true });
    expect(await iso(trak(1, 'vide'), box('udta', box('chpl', 'x')))).toMatchObject({ chapters: true });
  });
  it('finds nothing in junk', async () => {
    const junk = new Blob([Uint8Array.from({ length: 500 }, (_, i) => (i * 37) & 0xff)]);
    const nothing = { subtitles: 0, chapters: false, data: false };
    for (const file of [junk, new Blob([]), new Blob([new Uint8Array(40)]), new Blob(['\0\0\0\x01mdat'])]) {
      expect(await findExtras(file, true)).toEqual(nothing);
      expect(await findExtras(file, false)).toEqual(nothing);
    }
  });
});

describe('convert', () => {
  it.each([
    ['clip.mp4', 'mov', 'video/quicktime'],
    ['clip.mp4', 'mkv', 'video/x-matroska'],
    ['clip.mov', 'mkv', 'video/x-matroska'],
    ['vp9.webm', 'mp4', 'video/mp4'],
    ['h265.mp4', 'mov', 'video/quicktime'],
    ['full.mkv', 'mp4', 'video/mp4'],
  ] as const)('copies %s into %s, every packet as it was', async (name, container, mime) => {
    const [before, after] = [open(blob(name)), open(await copy(name, container))];
    expect(await after.getMimeType()).toContain(mime);
    expect(Math.abs((await after.computeDuration()) - (await before.computeDuration()))).toBeLessThan(0.05);
    const tracks = (i: Input) => i.getTracks().then((all) => Promise.all(all.map(async (t) => ({ codec: await t.getCodec(), packets: (await t.computePacketStats()).packetCount }))));
    expect(await tracks(after)).toEqual(await tracks(before));
  });
  it('keeps the title and the rotation', async () => {
    expect((await open(await copy('clip.mp4', 'mkv')).getMetadataTags()).title).toBe('Test clip');
    expect(await (await open(await copy('turned.mp4', 'mov')).getPrimaryVideoTrack())!.getRotation()).not.toBe(0);
  });
  it('keeps a hidden start hidden', async () => {
    expect(await open(await copy('hidden.mp4', 'mov')).computeDuration()).toBeCloseTo(0.5, 1);
  });
  it('fails, and never drops a track silently, when the browser can’t encode', async () => {
    const [k, file] = [key(), blob('clip.mp4')];
    const p = await probe(k, file);
    const able = { ...p, webCodecs: true, tracks: p.tracks.map((t) => (t.type === 'video' ? { ...t, decode: true, encode: ['vp9' as const] } : { ...t, decode: true, encode: ['opus' as const] })) };
    expect(await code(convert({ key: k, file, probe: able, plan: planFor(able, 'webm', 'keep').plan! }, () => {}))).toBe('encode');
  });
});
