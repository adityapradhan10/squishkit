/**
 * Serves dist/ like the production static host: directory indexes, trailing-slash redirects,
 * 404.html, and every header from public/_headers. Used by `pnpm preview` and Playwright.
 *   tsx scripts/serve.ts [port]
 */
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createGzip } from 'node:zlib';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const port = Number(process.argv[2] ?? process.env['PORT'] ?? 4322);

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
  '.pdf': 'application/pdf',
  '.xml': 'application/xml',
};

interface Rule {
  pattern: RegExp;
  headers: [string, string][];
}

/** Parses the Cloudflare/Netlify `_headers` format. */
export function parseHeaders(text: string): Rule[] {
  const rules: Rule[] = [];
  for (const line of text.split('\n')) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (!/^\s/.test(line)) {
      const src = line.trim().replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
      rules.push({ pattern: new RegExp(`^${src}$`), headers: [] });
    } else {
      const i = line.indexOf(':');
      rules.at(-1)?.headers.push([line.slice(0, i).trim(), line.slice(i + 1).trim()]);
    }
  }
  return rules;
}

const rules = parseHeaders(readFileSync(join(dist, '_headers'), 'utf8'));

createServer((req, res) => {
  const url = new URL(req.url ?? '/', `http://localhost:${port}`);
  let path = decodeURIComponent(url.pathname);
  const send = (status: number, file: string | null) => {
    for (const r of rules) if (r.pattern.test(url.pathname)) for (const [k, v] of r.headers) res.setHeader(k, v);
    if (!file) {
      res.writeHead(status).end();
      return;
    }
    const type = TYPES[extname(file)] ?? 'application/octet-stream';
    // Compress text like production hosts do, so local Lighthouse numbers are realistic.
    const gzip = /^(text\/|application\/(javascript|json|manifest\+json)|image\/svg)/.test(type) && /\bgzip\b/.test(String(req.headers['accept-encoding'] ?? ''));
    res.writeHead(status, { 'content-type': type, vary: 'accept-encoding', ...(gzip && { 'content-encoding': 'gzip' }) });
    if (req.method === 'HEAD') res.end();
    else if (gzip) createReadStream(file).pipe(createGzip()).pipe(res);
    else createReadStream(file).pipe(res);
  };
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, null);
  const file = normalize(join(dist, path));
  if (!file.startsWith(dist)) return send(403, null);
  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!path.endsWith('/')) {
      res.writeHead(301, { location: `${path}/${url.search}` }).end();
      return;
    }
    path = join(path, 'index.html');
  }
  const target = join(dist, path);
  if (existsSync(target) && statSync(target).isFile()) return send(200, target);
  return send(404, join(dist, '404.html'));
}).listen(port, '127.0.0.1', () => console.log(`serving dist/ on http://127.0.0.1:${port}`));
