/**
 * Post-deploy smoke test for the live site (`pnpm smoke`, run by CI right after each deploy).
 *
 * Checks that the live pages are byte-for-byte this build (waiting a little for the deploy to
 * spread), that they carry our security headers, that http:// and www. redirect to the canonical
 * https:// address, and that a real browser makes no request to another origin. That last check
 * is the one only a live test can do: a host can inject scripts into pages (Cloudflare's Web
 * Analytics does, for browsers only), which no local test sees.
 */
import { chromium, type Browser } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { headerCsp } from '../src/config/csp';
import { site } from '../src/config/site';

const PAGES = ['/', '/en/', '/ar/', '/zh/tools/', '/en/privacy-policy/', '/en/image-compress/'];
const ATTEMPTS = 12;
const WAIT_MS = 5000;

interface Seen {
  method: string;
  url: string;
}

/** Requests a page must not make: anything but a GET to our own origin (blob: and data: are local). */
export function foreignRequests(seen: Seen[], origin: string): string[] {
  return seen
    .filter(({ method, url }) => !/^(blob|data):/.test(url) && (method !== 'GET' || new URL(url).origin !== origin))
    .map(({ method, url }) => `${method} ${url}`);
}

/** What's wrong with a page's security headers, read through `get`. Empty when they're right. */
export function headerProblems(get: (name: string) => string | null): string[] {
  return [
    get('content-security-policy') !== headerCsp && 'the Content-Security-Policy is not the one in _headers',
    !get('strict-transport-security')?.includes('max-age=') && 'Strict-Transport-Security is missing',
  ].filter((p) => typeof p === 'string');
}

/** What's wrong with a redirect response. Empty when it's a permanent redirect to `expected`. */
export function redirectProblems(status: number, location: string | null, expected: string): string[] {
  const permanent = status === 301 || status === 308;
  return permanent && location === expected ? [] : [`expected 301 to ${expected}, got ${status} to ${location ?? 'nowhere'}`];
}

/** The built file a page path is served from. */
export function builtFile(path: string): string {
  return `dist${path}index.html`;
}

const sleep = (ms: number) => new Promise((done) => setTimeout(done, ms));

/** Fetches `path` until it matches the build (a deploy takes a few seconds to spread). */
async function servesThisBuild(path: string): Promise<string[]> {
  const built = readFileSync(builtFile(path), 'utf8');
  for (let i = 0; i < ATTEMPTS; i++) {
    const res = await fetch(new URL(path, site.url));
    if ((await res.text()) === built) return headerProblems((name) => res.headers.get(name)).map((p) => `${path}: ${p}`);
    await sleep(WAIT_MS);
  }
  return [`${path}: still not this build after ${(ATTEMPTS * WAIT_MS) / 1000} s`];
}

async function redirects(from: string, expected: string): Promise<string[]> {
  const res = await fetch(from, { redirect: 'manual' });
  return redirectProblems(res.status, res.headers.get('location'), expected).map((p) => `${from}: ${p}`);
}

/** Loads `path` in a real browser and lists requests to other origins and console errors. */
async function browse(browser: Browser, path: string): Promise<string[]> {
  const page = await browser.newPage();
  const seen: Seen[] = [];
  const errors: string[] = [];
  page.on('request', (r) => seen.push({ method: r.method(), url: r.url() }));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(new URL(path, site.url).href, { waitUntil: 'networkidle' });
  await page.close();
  return [...foreignRequests(seen, new URL(site.url).origin), ...errors].map((p) => `${path}: ${p}`);
}

async function main(): Promise<void> {
  const { host } = new URL(site.url);
  const problems = (
    await Promise.all([
      ...PAGES.map(servesThisBuild),
      redirects(`http://${host}/en/`, `${site.url}/en/`),
      redirects(`https://www.${host}/en/?in=x`, `${site.url}/en/?in=x`),
    ])
  ).flat();
  const browser = await chromium.launch();
  for (const path of PAGES) problems.push(...(await browse(browser, path)));
  await browser.close();

  if (problems.length > 0) {
    console.error(`Smoke test failed on ${site.url}:\n- ${problems.join('\n- ')}`);
    process.exit(1);
  }
  console.log(`Smoke test passed: ${PAGES.length} pages on ${site.url} are this build, with no foreign requests.`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
