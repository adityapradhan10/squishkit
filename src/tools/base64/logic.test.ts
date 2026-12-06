import { describe, expect, it } from 'vitest';
import { asText, bytesToBase64, decodeBase64, encodeText } from './logic';

const opts = { urlSafe: false, wrap: false };

describe('encode', () => {
  it('encodes UTF-8 text, standard and URL-safe', () => {
    expect(encodeText('Hello, world!', opts)).toBe('SGVsbG8sIHdvcmxkIQ==');
    expect(encodeText('नमस्ते 你好 مرحبا', opts)).toBe(btoa(String.fromCharCode(...new TextEncoder().encode('नमस्ते 你好 مرحبا'))));
    expect(bytesToBase64(new Uint8Array([0xfb, 0xff, 0xfe]), opts)).toBe('+//+');
    expect(bytesToBase64(new Uint8Array([0xfb, 0xff, 0xfe]), { urlSafe: true, wrap: false })).toBe('-__-');
    expect(encodeText('a', { urlSafe: true, wrap: false })).toBe('YQ');
    expect(encodeText('', opts)).toBe('');
  });
  it('wraps at 76 characters', () => {
    const s = encodeText('x'.repeat(100), { urlSafe: false, wrap: true });
    expect(s.split('\n').map((l) => l.length)).toEqual([76, 60]);
  });
  it('handles large inputs without stack overflow', () => {
    const big = new Uint8Array(3_000_000).fill(65);
    expect(bytesToBase64(big, opts)).toHaveLength(4_000_000);
  });
});

describe('decode', () => {
  it('round-trips text and accepts sloppy input', () => {
    const r = decodeBase64('  SGVsbG8s\nIHdvcmxkIQ  ');
    expect(r.ok && asText(r.bytes)).toBe('Hello, world!');
    const u = decodeBase64('-__-');
    expect(u.ok && [...u.bytes]).toEqual([0xfb, 0xff, 0xfe]);
  });
  it('reads data URLs and keeps their type', () => {
    const r = decodeBase64('data:text/plain;charset=utf-8;base64,aGk=');
    expect(r).toMatchObject({ ok: true, mime: 'text/plain' });
    expect(r.ok && asText(r.bytes)).toBe('hi');
  });
  it('reports where invalid input starts', () => {
    expect(decodeBase64('SGVs*bG8')).toEqual({ ok: false, at: 4 });
    expect(decodeBase64('  data:text/plain;base64,aG*k=')).toEqual({ ok: false, at: 27 });
    expect(decodeBase64('SG=Vs')).toMatchObject({ ok: false });
    expect(decodeBase64('SGVsb')).toMatchObject({ ok: false });
  });
  it('tells binary from text', () => {
    expect(asText(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBeNull();
    expect(asText(new Uint8Array([0xff, 0xfe]))).toBeNull();
    expect(asText(new TextEncoder().encode('tab\tand\nnew line'))).toBe('tab\tand\nnew line');
  });
});
