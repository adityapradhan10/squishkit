import { describe, expect, it } from 'vitest';
import { decodeComponent, decodePunycode, isTracking, parseQuery, parseUrl, readable, sortParams, splitQuery, unicodeHost, withParams } from './logic';

const url = (s: string) => {
  const r = parseUrl(s);
  if (r.ok !== true) throw new Error(s);
  return r;
};

describe('parseUrl', () => {
  it('parses full URLs and assumes https:// for bare hosts', () => {
    expect(url('https://user:pw@example.com:8443/a/b?x=1#top').url.port).toBe('8443');
    expect(url('example.com/path').assumed).toBe(true);
    expect(url('localhost:3000/x').url.href).toBe('https://localhost:3000/x');
    expect(url('mailto:ana@example.com').url.protocol).toBe('mailto:');
    expect(parseUrl('not a url')).toEqual({ ok: false });
    expect(parseUrl('https://exa[mple.com')).toEqual({ ok: false });
    expect(parseUrl('  ')).toEqual({ ok: 'empty' });
  });
});

describe('punycode', () => {
  it('decodes what the browser encodes, for many scripts', () => {
    for (const host of ['例子.测试', 'مثال.إختبار', 'उदाहरण.परीक्षा', 'bücher.de', 'пример.рф', 'παράδειγμα.δοκιμή', 'ｅｘａｍｐｌｅ.com']) {
      const ascii = new URL(`https://${host}/`).hostname;
      // Full-width "ｅｘａｍｐｌｅ" is mapped to plain ASCII by the browser; the rest round-trip exactly.
      expect(unicodeHost(ascii)).toBe(ascii.includes('xn--') ? host : ascii);
    }
    expect(decodePunycode('bcher-kva')).toBe('bücher');
    expect(unicodeHost('xn--zz.example')).toBe('xn--zz.example');
  });
  it('shows a readable URL', () => {
    expect(readable(url('https://xn--fsqu00a.xn--0zwm56d/%E8%B7%AF?q=%E0%A4%A8#a%20b').url)).toBe('https://例子.测试/路?q=न#a b');
    expect(readable(url('https://example.com/100%').url)).toBe('https://example.com/100%');
  });
});

describe('query editing', () => {
  const text = 'https://shop.example/p?id=7&utm_source=news&q=a+b%2Cc&flag&empty=#reviews';
  it('splits and decodes parameters', () => {
    expect(splitQuery(text)).toEqual({ before: 'https://shop.example/p', query: 'id=7&utm_source=news&q=a+b%2Cc&flag&empty=', hash: '#reviews' });
    expect(parseQuery(splitQuery(text).query).map((p) => [p.key, p.value])).toEqual([
      ['id', '7'],
      ['utm_source', 'news'],
      ['q', 'a b,c'],
      ['flag', ''],
      ['empty', ''],
    ]);
    expect(splitQuery('https://x.dev/#a?b')).toEqual({ before: 'https://x.dev/', query: null, hash: '#a?b' });
  });
  it('rewrites only what changed', () => {
    const params = parseQuery(splitQuery(text).query);
    expect(withParams(text, params)).toBe(text);
    const edited = params.map((p) => (p.key === 'id' ? { ...p, value: '8 & 9', raw: null } : p));
    expect(withParams(text, edited)).toBe('https://shop.example/p?id=8+%26+9&utm_source=news&q=a+b%2Cc&flag&empty=#reviews');
    expect(withParams(text, params.filter((p) => !isTracking(p.key)))).toBe('https://shop.example/p?id=7&q=a+b%2Cc&flag&empty=#reviews');
    expect(withParams(text, [])).toBe('https://shop.example/p#reviews');
    expect(withParams('https://a.dev/#x', [{ key: 'नाम', value: 'राम', raw: null }])).toBe('https://a.dev/?%E0%A4%A8%E0%A4%BE%E0%A4%AE=%E0%A4%B0%E0%A4%BE%E0%A4%AE#x');
  });
  it('sorts, spots trackers and survives bad escapes', () => {
    expect(sortParams(parseQuery('b=1&a=2&B=3')).map((p) => p.key)).toEqual(['B', 'a', 'b']);
    expect(['utm_campaign', 'UTM_Medium', 'fbclid', 'gclid', 'id', 'page'].map(isTracking)).toEqual([true, true, true, true, false, false]);
    expect(decodeComponent('%E0%A4')).toBe('%E0%A4');
    expect(parseQuery('a=%ZZ')[0]!.value).toBe('%ZZ');
  });
});
