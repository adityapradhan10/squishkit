import { readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { expect, test } from './fixtures';

/** Every built page, straight from dist/, so new pages are crawled automatically. */
const dist = new URL('../dist/', import.meta.url).pathname;
function* pages(dir: string): Generator<string> {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (!['_astro', 'vendor', 'fonts', 'licenses', 'search'].includes(name)) yield* pages(p);
    } else if (name === 'index.html') yield `/${relative(dist, p).replace(/index\.html$/, '')}`;
  }
}
const all = [...pages(dist)].sort();
const groups = Map.groupBy(all, (p) => p.split('/')[1] || 'root');

test('the crawl covers every locale and tool', () => {
  expect([...groups.keys()].sort()).toEqual(['ar', 'en', 'es', 'hi', 'root', 'zh']);
  expect(all.length).toBeGreaterThan(50);
});

for (const [group, paths] of groups) {
  test(`crawl ${group}: ${paths.length} pages load with no outside requests`, async ({ page }) => {
    // About half a second per page; the page count grows with every tool.
    test.setTimeout(30_000 + paths.length * 1_500);
    for (const path of paths) {
      const res = await page.goto(path, { waitUntil: 'networkidle' });
      // The root page forwards to a language at once; Firefox then reports no response for it.
      const status = res ? res.status() : (await page.request.get(path)).status();
      expect(status, path).toBe(200);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `${path} horizontal overflow`).toBeLessThanOrEqual(0);
    }
  });
}

test('the security headers are served', async ({ request }) => {
  const res = await request.get('/en/');
  const csp = res.headers()['content-security-policy'] ?? '';
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("connect-src 'self'");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(res.headers()['referrer-policy']).toBe('no-referrer');
});

test('unknown pages get the 404 page', async ({ page }) => {
  const res = await page.goto('/en/no-such-tool/');
  expect(res?.status()).toBe(404);
  await expect(page.locator('h1')).toBeVisible();
});
