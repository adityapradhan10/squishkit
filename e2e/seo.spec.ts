import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { expect, test } from './fixtures';
import { site } from '../src/config/site';

/** Built pages and their share images, straight from dist/. */
const dist = new URL('../dist/', import.meta.url).pathname;
function* html(dir: string): Generator<string> {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (!['_astro', 'vendor', 'fonts', 'licenses', 'search', 'og'].includes(name)) yield* html(p);
    } else if (name === 'index.html') yield p;
  }
}
const pngSize = (file: string) => {
  const b = readFileSync(file);
  return { png: b.subarray(1, 4).toString() === 'PNG', width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
};

test('every page has a 1200×630 share image, and the sitemap lists exactly the indexable pages', () => {
  const sitemap = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
  const listed = new Set([...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]!).pathname));
  const indexable = new Set<string>();
  for (const file of html(dist)) {
    const page = `/${relative(dist, file).replace(/index\.html$/, '')}`;
    const doc = readFileSync(file, 'utf8');
    if (/<meta name="robots" content="noindex"/.test(doc)) continue;
    indexable.add(page);
    const image = /<meta property="og:image" content="([^"]+)"/.exec(doc)?.[1];
    expect(image, `${page} og:image`).toBeDefined();
    const local = join(dist, new URL(image!, site.url).pathname);
    expect(existsSync(local), `${page} share image ${image}`).toBe(true);
    expect(pngSize(local), `${page} share image size`).toEqual({ png: true, width: 1200, height: 630 });
    expect(doc, page).toContain('<meta name="twitter:card" content="summary_large_image">');
  }
  expect([...listed].sort()).toEqual([...indexable].sort());
});

test('robots.txt and sitemap.xml are served', async ({ request }) => {
  const robots = await request.get('/robots.txt');
  expect(robots.ok()).toBe(true);
  expect(await robots.text()).toContain('Sitemap: ');
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.ok()).toBe(true);
  expect(sitemap.headers()['content-type']).toMatch(/xml/);
});
