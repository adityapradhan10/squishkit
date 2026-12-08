/**
 * Bundle checks on the built site:
 * 1. Isolation: heavy libraries reach a page's main thread (statically or by dynamic import)
 *    only on the tools that use them. Code that runs only in a tool's worker is not counted.
 * 2. Budget: the JavaScript a page loads up front (static import graph), gzipped, stays under
 *    BUDGET. Lazily imported code (palette, drop sheet, ZIP, pdf.js) is not part of it.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const dist = new URL('../dist/', import.meta.url).pathname;
const BUDGET = { home: 90_000, page: 90_000, tool: 150_000 }; // gzipped bytes

/** Library → a string that survives minification → pages (tool ids) allowed to load it. */
const MARKERS: Record<string, { re: RegExp; allowed: string[] }> = {
  'pdfjs-dist': { re: /Invalid PDF structure/, allowed: ['pdf-split', 'pdf-extract-text', 'pdf-organize'] },
  '@cantoo/pdf-lib (worker only)': { re: /PDFDocument\.load/, allowed: [] },
  '@jsquash/* (worker only)': { re: /mozjpeg_enc|squoosh_oxipng|avif_enc/, allowed: [] },
  diff: { re: /No newline at end of file/, allowed: ['text-diff'] },
  'jsonc-parser': { re: /InvalidCommentToken/, allowed: ['json-format', 'json-yaml', 'json-to-types', 'json-diff'] },
  'yaml (worker only)': { re: /BLOCK_AS_IMPLICIT_KEY/, allowed: [] },
  'sql-formatter (worker only)': { re: /Parse error at token/, allowed: [] },
  cronstrue: { re: /atX0SecondsPastTheMinuteGt20/, allowed: ['cron'] },
  croner: { re: /CronPattern/, allowed: ['cron'] },
  'papaparse (worker only)': { re: /Unable to auto-detect delimiting character/, allowed: [] },
  'markdown-it (worker only)': { re: /smartquotes/, allowed: [] },
  turndown: { re: /bulletListMarker/, allowed: ['markdown-html'] },
  'exifr (worker only)': { re: /Unknown file format/, allowed: [] },
  'qrcode-generator': { re: /code length overflow/, allowed: ['qr-generate'] },
  'mediabunny (worker only)': { re: /No "moov" box found/, allowed: [] },
  'LAME MP3 encoder (worker only, own file)': { re: /MP3 encoder worker failed to load or crashed/, allowed: [] },
  'libFLAC encoder (worker only)': { re: /FLAC encoder worker failed to load or crashed/, allowed: [] },
};

/** Copyleft code that must ship as a file of its own (docs/risks.md §1a): no other marker may match its file. */
const OWN_FILE = ['LAME MP3 encoder (worker only, own file)'];

const STATIC = /\b(?:from|import)\s*(["'`])([^"'`\s]+\.m?js)\1/g;
const DYNAMIC = /\bimport\(\s*(["'`])([^"'`\s]+\.m?js)\1\s*\)/g;
const cache = new Map<string, string>();
const read = (file: string) => cache.get(file) ?? (cache.set(file, readFileSync(file, 'utf8')), cache.get(file)!);
const toFile = (url: string, from: string) => (url.startsWith('/') ? join(dist, url) : resolve(from, '..', url));

function graph(roots: string[], withDynamic: boolean): Set<string> {
  const seen = new Set<string>();
  const stack = [...roots];
  while (stack.length) {
    const f = stack.pop()!;
    if (seen.has(f)) continue;
    seen.add(f);
    const src = read(f);
    for (const re of withDynamic ? [STATIC, DYNAMIC] : [STATIC]) for (const m of src.matchAll(re)) stack.push(toFile(m[2]!, f));
  }
  return seen;
}

function* pages(dir: string): Generator<string> {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name !== '_astro' && name !== 'vendor') yield* pages(p);
    } else if (name === 'index.html') yield p;
  }
}

const toolIds = new Set(readdirSync(new URL('../src/tools/', import.meta.url)));
const problems: string[] = [];
const rows: [string, number][] = [];

for (const page of pages(dist)) {
  const rel = relative(dist, page).replace(/index\.html$/, '') || '/';
  const segs = rel.split('/').filter(Boolean);
  const tool = segs[1] && toolIds.has(segs[1]) ? segs[1] : null;
  const html = read(page);
  const eager = [...html.matchAll(/(?:\bsrc|component-url|renderer-url)="(\/_astro\/[^"]+\.m?js)"/g)].map((m) => join(dist, m[1]!));
  const lazy = [...html.matchAll(/["'`](\/_astro\/[^"'`]+\.m?js)["'`]/g)].map((m) => join(dist, m[1]!));

  const upfront = graph(eager, false);
  const bytes = [...upfront].reduce((n, f) => n + gzipSync(read(f)).length, 0);
  const kind = tool ? 'tool' : segs.length <= 1 ? 'home' : 'page';
  if (bytes > BUDGET[kind]) problems.push(`${rel}: ${bytes} B gzipped up-front JS exceeds the ${kind} budget of ${BUDGET[kind]} B`);
  if (segs[0] === 'en' || rel === '/') rows.push([rel, bytes]);

  const everything = graph([...eager, ...lazy], true);
  for (const [lib, { re, allowed }] of Object.entries(MARKERS)) {
    if (tool && allowed.includes(tool)) continue;
    const hit = [...everything].find((f) => re.test(read(f)));
    if (hit) problems.push(`${rel}: loads ${lib} (${relative(dist, hit)}) but is not allowed to`);
  }
}

// A marker that matches nothing would make the isolation check pass vacuously.
const jsFiles = readdirSync(join(dist, '_astro')).filter((f) => /\.m?js$/.test(f));
const jsByFile = jsFiles.map((f) => [f, read(join(dist, '_astro', f))] as const);
const allJs = jsByFile.map(([, src]) => src);
for (const [lib, { re }] of Object.entries(MARKERS)) if (!allJs.some((src) => re.test(src))) problems.push(`marker for ${lib} matches no built file; update MARKERS`);

/** The other markers that match `src`, for a file that holds `lib`. */
const sharing = (lib: string, src: string) => Object.entries(MARKERS).filter(([other, m]) => other !== lib && m.re.test(src)).map(([other]) => other);
for (const lib of OWN_FILE) {
  for (const [file, src] of jsByFile.filter(([, s]) => MARKERS[lib]!.re.test(s))) {
    const mixed = sharing(lib, src);
    if (mixed.length) problems.push(`${lib} is merged into ${file} with ${mixed.join(', ')}; it must be a file of its own`);
  }
}

for (const [rel, bytes] of rows.sort((a, b) => b[1] - a[1])) console.log(`${(bytes / 1024).toFixed(1).padStart(7)} kB gz  ${rel}`);
if (problems.length) {
  console.error(`check-chunks: ${problems.length} problem(s)\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.log('check-chunks: budgets and isolation OK.');
