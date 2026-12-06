import { describe, expect, it } from 'vitest';
import { jsExternalRefs } from './scan-dist';

describe('scan-dist JS rules', () => {
  it('flags external URLs where the browser would request them', () => {
    const code = [
      'fetch("https://a.example/x")',
      "new URL('https://b.example/api')",
      'xhr.open("POST", "https://c.example/collect")',
      'location.href = "https://d.example/"',
      'location.assign(`https://e.example/`)',
      'img.src = "//f.example/pixel.gif"',
      'new WebSocket("wss://g.example/")',
    ].join(';\n');
    expect(jsExternalRefs(code)).toEqual([
      'call https://a.example/x',
      'new URL https://b.example/api',
      'XHR open https://c.example/collect',
      'location https://d.example/',
      'location https://e.example/',
      '.src = //f.example/pixel.gif',
      'call wss://g.example/',
    ]);
  });
  it('ignores plain strings, links and our own origin', () => {
    expect(jsExternalRefs('const docs = "https://example.com/docs"; a.href = "https://x.example"; fetch("/search/en.json"); new URL("https://squishkit.site/en/")')).toEqual([]);
  });
});
