/**
 * Markdown ⇄ HTML: options and the small pure helpers that run on the page. The converters live
 * in render.ts (markdown-it, in the worker) and turndown.ts (loaded only for HTML → Markdown).
 */

export type Direction = 'auto' | 'toHtml' | 'toMarkdown';

export interface Options {
  /** Markdown → HTML: pass raw HTML in the Markdown through (otherwise it is shown as text). */
  readonly html: boolean;
  /** Markdown → HTML: single line breaks become <br>. */
  readonly breaks: boolean;
  /** Markdown → HTML: bare URLs become links. */
  readonly linkify: boolean;
  /** Markdown → HTML: a complete page with <!doctype>, <head> and <body>. */
  readonly page: boolean;
  /** HTML → Markdown: list bullet. */
  readonly bullet: '-' | '*';
}

const BLOCK = /^\s*(<!--[\s\S]*?-->\s*)*<(!doctype|html|head|body|div|p|h[1-6]|ul|ol|li|table|section|article|header|footer|main|nav|span|a|b|i|em|strong|br|hr|img|blockquote|pre|code|figure|dl)\b/i;

/** HTML if it starts with a common HTML tag; anything else is Markdown. */
export function detect(text: string): 'html' | 'markdown' {
  return BLOCK.test(text) ? 'html' : 'markdown';
}

/** What the input becomes for a chosen direction. */
export function target(text: string, direction: Direction): 'html' | 'markdown' {
  if (direction === 'toHtml') return 'html';
  if (direction === 'toMarkdown') return 'markdown';
  return detect(text) === 'html' ? 'markdown' : 'html';
}

/** The first heading's text, for a page title. */
export function firstHeading(markdown: string): string | null {
  const m = /^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$/m.exec(markdown);
  return m ? m[1]! : null;
}

const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Wraps rendered HTML in a minimal complete page. */
export function wrapPage(body: string, title: string, lang: string): string {
  return `<!doctype html>\n<html lang="${escapeHtml(lang)}">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>${escapeHtml(title)}</title>\n</head>\n<body>\n${body}</body>\n</html>\n`;
}

/**
 * Tags that can reach the network (or retarget it) without scripts or a click: <link
 * rel=dns-prefetch/preconnect> isn't covered by CSP, <meta http-equiv=refresh> navigates and
 * <base> rewrites every URL. They're removed from the preview only; the HTML output is untouched.
 */
const NETWORK_TAGS = /<\s*\/?\s*(?:link|meta|base)(?=[\s/>])[^>]*>?/gi;

export function stripNetworkTags(html: string): string {
  return html.replace(NETWORK_TAGS, '');
}

/** The sandboxed preview document: the rendered HTML plus a small readable stylesheet. */
export function previewDoc(rawBody: string, dark: boolean): string {
  const body = stripNetworkTags(rawBody);
  const css = `:root{color-scheme:${dark ? 'dark' : 'light'}}body{margin:0;padding:1rem 1.25rem;font:16px/1.6 system-ui,sans-serif;color:${dark ? '#e8e8e8' : '#1d1d1f'};background:${dark ? '#1b1b1b' : '#fff'};overflow-wrap:anywhere}img{max-inline-size:100%}pre{overflow:auto;padding:.75rem;border-radius:6px;background:${dark ? '#2a2a2a' : '#f4f4f5'}}code{font-family:ui-monospace,monospace;font-size:.9em}table{border-collapse:collapse}th,td{border:1px solid ${dark ? '#444' : '#ccc'};padding:.3rem .6rem;text-align:start}blockquote{margin-inline:0;padding-inline-start:1rem;border-inline-start:3px solid ${dark ? '#555' : '#ddd'};color:${dark ? '#bbb' : '#555'}}a{color:${dark ? '#8ab4ff' : '#0b57d0'}}`;
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src 'self' blob: data:; style-src 'unsafe-inline'"><base target="_blank"><style>${css}</style></head><body dir="auto">${body}</body></html>`;
}
