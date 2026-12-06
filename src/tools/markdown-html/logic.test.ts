import { describe, expect, it } from 'vitest';
import { detect, firstHeading, previewDoc, stripNetworkTags, target, wrapPage } from './logic';
import { renderMarkdown, toHtml } from './render';
import { toMarkdown } from './turndown';

const md = { html: false, breaks: false, linkify: false };

describe('Markdown → HTML', () => {
  it('renders CommonMark with GitHub tables and strikethrough, any script', () => {
    expect(toHtml('# नमस्ते\n\n**مرحبا** ~~old~~ `x<y`', md)).toBe('<h1>नमस्ते</h1>\n<p><strong>مرحبا</strong> <s>old</s> <code>x&lt;y</code></p>\n');
    expect(toHtml('| a | b |\n|---|:-:|\n| 1 | 2 |', md)).toContain('<td style="text-align:center">2</td>');
  });
  it('escapes raw HTML and drops script links unless asked', () => {
    expect(toHtml('<b>x</b> <script>alert(1)</script>', md)).toBe('<p>&lt;b&gt;x&lt;/b&gt; &lt;script&gt;alert(1)&lt;/script&gt;</p>\n');
    expect(toHtml('<b>x</b>', { ...md, html: true })).toBe('<p><b>x</b></p>\n');
    expect(toHtml('[x](javascript:alert(1))', md)).not.toContain('href');
  });
  it('line breaks and bare links on request', () => {
    expect(toHtml('a\nb', { ...md, breaks: true })).toBe('<p>a<br>\nb</p>\n');
    expect(toHtml('see https://example.com', { ...md, linkify: true })).toContain('<a href="https://example.com">');
  });
  it('wraps a full page titled after the first heading', () => {
    expect(firstHeading('intro\n## 标题 ##\n# later')).toBe('标题');
    const r = renderMarkdown('# A & B\n\ntext', { ...md, page: true, bullet: '-' }, 'hi', 'Document');
    expect(r.output).toBe(wrapPage('<h1>A &amp; B</h1>\n<p>text</p>\n', 'A & B', 'hi'));
    expect(wrapPage('', '<x>', 'en')).toContain('<title>&lt;x&gt;</title>');
  });
});

describe('HTML → Markdown', () => {
  it('converts headings, emphasis, links, code and tables', () => {
    expect(toMarkdown('<h2>Título</h2><p>Un <em>texto</em> con <strong>negrita</strong> y <a href="https://x.es">enlace</a>.</p><pre><code class="language-js">let a = 1;\n</code></pre><table><thead><tr><th>a</th><th>b</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table>', { bullet: '-' })).toBe(
      '## Título\n\nUn *texto* con **negrita** y [enlace](https://x.es).\n\n```js\nlet a = 1;\n```\n\n| a | b |\n| --- | --- |\n| 1 | 2 |\n',
    );
  });
  it('writes compact lists, nested and numbered', () => {
    expect(toMarkdown('<ul><li>one<ul><li>nested</li></ul></li><li>two<p>para</p></li></ul><ol start="3"><li>a</li><li>b</li></ol>', { bullet: '*' })).toBe('* one\n  * nested\n* two\n\n  para\n\n3. a\n4. b\n');
  });
  it('drops scripts and styles, escapes Markdown characters in text', () => {
    expect(toMarkdown('<style>p{}</style><script>x()</script><p>1. not a list *really*</p>', { bullet: '-' })).toBe('1\\. not a list \\*really\\*\n');
  });
  it('round-trips', () => {
    const src = '# 你好\n\n- a\n- b\n\n> quote\n\n| x | y |\n| --- | --- |\n| 1 | 2 |\n';
    expect(toMarkdown(toHtml(src, md), { bullet: '-' })).toBe(src);
  });
});

describe('detect and preview', () => {
  it('detects HTML by its opening tag', () => {
    expect(detect('<!-- c --><div>x</div>')).toBe('html');
    expect(detect('  <p>hi')).toBe('html');
    expect(detect('# Title\n<b>x</b>')).toBe('markdown');
    expect(detect('a < b')).toBe('markdown');
  });
  it('picks the direction, and the preview has no scripts of its own', () => {
    expect([target('<p>x</p>', 'auto'), target('# x', 'auto'), target('<p>x</p>', 'toHtml')]).toEqual(['markdown', 'html', 'html']);
    expect(previewDoc('<p>x</p>', true)).not.toMatch(/<script/i);
  });
});

describe('preview document', () => {
  it('drops tags that reach the network without a click', () => {
    const body = toHtml('<link rel="dns-prefetch" href="//x.example"><LINK/rel=preconnect href=//y.example>\n\n<meta http-equiv="refresh" content="0;url=//z.example"><base href="//w.example/"><p>ok</p>', { ...md, html: true });
    const doc = previewDoc(body, false);
    expect(doc).not.toMatch(/example/);
    expect(doc).toContain('<p>ok</p>');
    expect(doc.match(/<base\b/g)).toHaveLength(1); // only our own target=_blank
    expect(doc).toContain(`default-src 'none'`);
  });
  it('leaves look-alike tags and the HTML output alone', () => {
    expect(stripNetworkTags('<linkify>a</linkify><metadata>b</metadata>')).toBe('<linkify>a</linkify><metadata>b</metadata>');
    expect(toHtml('<link rel="x">', { ...md, html: true })).toContain('<link rel="x">');
  });
});
