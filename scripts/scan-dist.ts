/**
 * Scans the built site for anything that would make the browser contact another origin
 * (CLAUDE.md rule 1). The CSP blocks such requests at runtime and the e2e crawl catches them;
 * this catches them earlier, with a file name.
 *
 * Fails on:
 * - HTML: external URLs in attributes that load something (script/img/link/iframe/source/...
 *   src, srcset, data, poster, link href except canonical/alternate, form action, inline url()).
 * - CSS: external url() or @import.
 * - JS, with an absolute external URL literal: fetch/import/importScripts/Worker/WebSocket/
 *   EventSource/sendBeacon/window.open calls, `new URL(…)`, XMLHttpRequest `.open(method, url)`,
 *   `location = / .href = / .assign( / .replace(`, and `.src = ` assignments (images, scripts).
 * Plain links (<a href>) and metadata (canonical, hreflang, og:*) are not requests and are allowed.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { site } from '../src/config/site';

const dist = new URL('../dist/', import.meta.url).pathname;
const self = new URL(site.url).host;
const problems: string[] = [];

const external = (u: string) => {
  const t = u.trim();
  if (/^(data|blob|mailto|tel|javascript|about):/i.test(t)) return false;
  if (!/^(https?:|wss?:)?\/\//i.test(t)) return false;
  try {
    return new URL(t, site.url).host !== self;
  } catch {
    return true;
  }
};

function* files(dir: string): Generator<string> {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) yield* files(p);
    else yield p;
  }
}

const cssUrls = (css: string) => [...css.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)|@import\s+(['"])([^'"]+)\3/g)].map((m) => m[2] ?? m[4] ?? '');

function scanHtml(file: string, html: string) {
  for (const tag of html.matchAll(/<([a-z][a-z0-9-]*)\b([^>]*)>/gi)) {
    const name = tag[1]!.toLowerCase();
    const attrs = new Map([...tag[2]!.matchAll(/([a-z-:]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/gi)].map((a) => [a[1]!.toLowerCase(), a[3] ?? a[4] ?? a[5] ?? '']));
    const check = (attr: string) => {
      const v = attrs.get(attr);
      if (v === undefined) return;
      const urls = attr.endsWith('srcset') ? v.split(',').map((s) => s.trim().split(/\s+/)[0] ?? '') : [v];
      for (const u of urls) if (external(u)) problems.push(`${file}: <${name} ${attr}="${u}">`);
    };
    for (const a of ['src', 'srcset', 'data', 'poster', 'action', 'formaction', 'background', 'ping', 'imagesrcset']) check(a);
    if (name === 'link' && !/\b(canonical|alternate)\b/i.test(attrs.get('rel') ?? '')) check('href');
    if (name === 'meta' && /refresh/i.test(attrs.get('http-equiv') ?? '') && external((attrs.get('content') ?? '').replace(/^.*url=/i, ''))) problems.push(`${file}: meta refresh to another site`);
    const style = attrs.get('style');
    if (style) for (const u of cssUrls(style)) if (external(u)) problems.push(`${file}: inline style url(${u})`);
  }
  for (const block of html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) for (const u of cssUrls(block[1]!)) if (external(u)) problems.push(`${file}: <style> url(${u})`);
}

/**
 * Places where a URL string makes the browser contact it. Each ends right before the URL literal;
 * `jsExternalRefs` then reads the quoted absolute URL that follows.
 */
const JS_SINKS: [string, RegExp][] = [
  ['call', /\b(?:fetch|importScripts|import|Worker|SharedWorker|WebSocket|EventSource|sendBeacon|open)\s*\(\s*$/],
  ['new URL', /\bnew\s+URL\s*\(\s*$/],
  ['XHR open', /\.open\s*\(\s*(['"`])[A-Za-z]+\1\s*,\s*$/],
  ['location', /\blocation(?:\.href)?\s*=\s*$|\blocation\.(?:assign|replace)\s*\(\s*$/],
  ['.src =', /\.src\s*=\s*$/],
];
// The host must be written out: `https://${host}` is built from input at runtime, not a fixed address.
const URL_LITERAL = /(['"`])((?:https?:|wss?:)?\/\/[A-Za-z0-9.-]+(?:[:/?#][^'"`\s]*)?)\1/g;

/** Every external URL literal in a script that sits where it would be requested. */
export function jsExternalRefs(code: string): string[] {
  const out: string[] = [];
  for (const m of code.matchAll(URL_LITERAL)) {
    const url = m[2]!;
    if (!external(url)) continue;
    const before = code.slice(Math.max(0, m.index - 80), m.index);
    const sink = JS_SINKS.find(([, re]) => re.test(before));
    if (sink) out.push(`${sink[0]} ${url}`);
  }
  return out;
}

function main() {
  let count = 0;
  for (const path of files(dist)) {
    const file = relative(dist, path);
    if (file.startsWith('vendor/')) continue; // pdf.js data files: fonts/CMaps/WASM, no code that fetches
    count++;
    const text = () => readFileSync(path, 'utf8');
    if (/\.html?$/.test(file)) {
      scanHtml(file, text());
    } else if (file.endsWith('.css')) {
      for (const u of cssUrls(text())) if (external(u)) problems.push(`${file}: url(${u})`);
    } else if (/\.m?js$/.test(file)) {
      for (const ref of jsExternalRefs(text())) problems.push(`${file}: ${ref}`);
    } else if (/\.(webmanifest|json)$/.test(file)) {
      for (const m of text().matchAll(/"(?:src|start_url|scope|url)"\s*:\s*"([^"]+)"/g)) if (external(m[1]!)) problems.push(`${file}: ${m[1]}`);
    }
  }

  if (problems.length) {
    console.error(`scan-dist: ${problems.length} external reference(s) found:\n  ${problems.join('\n  ')}`);
    process.exit(1);
  }
  console.log(`scan-dist: ${count} files, no external requests referenced.`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
