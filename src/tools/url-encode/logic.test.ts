import { describe, expect, it } from 'vitest';
import { urlDecode, urlEncode } from './logic';

describe('urlEncode', () => {
  it('encodes a component strictly (RFC 3986)', () => {
    expect(urlEncode("a b&c=d/é!'()*~", 'component')).toBe('a%20b%26c%3Dd%2F%C3%A9%21%27%28%29%2A~');
    expect(urlEncode('a\uD83Db', 'component')).toBe('a%EF%BF%BDb');
    expect(urlEncode('\uDE00', 'url')).toBe('%EF%BF%BD');
    expect(urlEncode('नमस्ते', 'component')).toBe('%E0%A4%A8%E0%A4%AE%E0%A4%B8%E0%A5%8D%E0%A4%A4%E0%A5%87');
  });
  it('keeps the structure of a whole URL', () => {
    expect(urlEncode('https://example.com/a b?q=é&x=1#top', 'url')).toBe('https://example.com/a%20b?q=%C3%A9&x=1#top');
  });
  it('uses + for spaces in form data', () => {
    expect(urlEncode('a b+c', 'form')).toBe('a+b%2Bc');
  });
});

describe('urlDecode', () => {
  it('decodes and round-trips', () => {
    for (const s of ['a b&c=d/é', '你好 مرحبا 👩‍💻', '']) expect(urlDecode(urlEncode(s, 'component'), 'component')).toEqual({ ok: true, text: s });
    expect(urlDecode('a+b%2Bc', 'form')).toEqual({ ok: true, text: 'a b+c' });
    expect(urlDecode('a+b', 'component')).toEqual({ ok: true, text: 'a+b' });
  });
  it('points at a broken sequence', () => {
    expect(urlDecode('ok%20then%E0%A4', 'component')).toEqual({ ok: false, at: 9 });
    expect(urlDecode('100%', 'component')).toEqual({ ok: false, at: 3 });
  });
});
