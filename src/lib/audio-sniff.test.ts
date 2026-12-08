import { describe, expect, it } from 'vitest';
import { frameKind } from './audio-sniff';
import { sniffBytes } from './sniff';

/** `count` frames of `length` bytes, each starting with `header`, after `junk` zero bytes. */
function frames(header: readonly number[], length: number, { count = 2, junk = 0 } = {}) {
  const b = new Uint8Array(junk + length * count);
  for (let i = 0; i < count; i++) b.set(header, junk + i * length);
  return b;
}
const MP3_128 = [0xff, 0xfb, 0x90, 0x00]; // MPEG-1, 128 kbps, 44.1 kHz: 417 bytes
const ADTS = [0xff, 0xf1, 0x50, 0x80, 0x19, 0x1f, 0xfc]; // 44.1 kHz, 200 bytes

describe('frameKind', () => {
  it.each([
    ['MPEG-1 at 128 kbps', frames(MP3_128, 417)],
    ['MPEG-1 with padding', frames([0xff, 0xfb, 0x92, 0], 418)],
    ['MPEG-2 at 64 kbps, 22.05 kHz', frames([0xff, 0xf3, 0x80, 0], 208)],
    ['MPEG-2.5 at 8 kbps, 8 kHz', frames([0xff, 0xe3, 0x18, 0], 72)],
    ['a frame longer than what was read', frames([0xff, 0xfb, 0xe0, 0], 1044).subarray(0, 1024)],
    ['frames after some junk', frames(MP3_128, 417, { junk: 100 })],
  ])('finds MP3: %s', (_, b) => {
    expect(frameKind(b)).toBe('audio/mpeg');
    expect(sniffBytes(b)).toBe('audio/mpeg');
  });
  it('finds raw AAC', () => {
    expect(sniffBytes(frames(ADTS, 200))).toBe('audio/aac');
  });
  it('isn’t fooled by a stray sync pattern', () => {
    expect(frameKind(frames(MP3_128, 300, { count: 3 }))).toBeNull();
    expect(frameKind(frames(MP3_128, 417, { count: 1, junk: 5 }))).toBeNull();
    expect(frameKind(new Uint8Array(1024).fill(0xff))).toBeNull();
    // UTF-16 text, and headers with reserved or unused values.
    expect(frameKind(Uint8Array.of(0xff, 0xfe, 0x68, 0, 0x69, 0, 0x21, 0))).toBeNull();
    for (const b2 of [0x00, 0xf0, 0x9c]) expect(frameKind(Uint8Array.of(0xff, 0xfb, b2, 0, 0, 0, 0, 0))).toBeNull();
    expect(frameKind(Uint8Array.of(0xff, 0xeb, 0x90, 0, 0, 0, 0, 0))).toBeNull();
    expect(frameKind(Uint8Array.of(0xff, 0xf1, 0x50, 0, 0, 0, 0, 0))).toBeNull();
    expect(frameKind(new Uint8Array())).toBeNull();
  });
});
