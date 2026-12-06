import type { Page } from '@playwright/test';
import { expect, runTool, test } from './fixtures';
import { site } from '../src/config/site';

const png = new URL('../src/tools/image-compress/fixtures/gradient.png', import.meta.url).pathname;

/** Waits until the service worker controls the page and this page is in the offline cache. */
async function waitForOfflineCopy(page: Page) {
  // Set by src/scripts/site.ts once the page and the files it loaded are in the offline cache.
  await page.locator('html[data-offline-ready]').waitFor({ state: 'attached', timeout: 15_000 });
}

// Playwright's offline mode in Firefox stops the page's own requests but not the service worker's,
// so there these tests would pass without proving anything.
test.skip(({ browserName }) => browserName === 'firefox', "Firefox's offline emulation doesn't reach the service worker");

test.describe(() => {
  // WebKit reports the service worker's failed fetch of the never-visited page (the control below).
  test.use({ allowErrors: [/^no-response|\/en\/pdf-merge\//] });

  test('a text tool keeps working offline after one visit', async ({ page, context }) => {
    await page.goto('/en/word-count/');
    await waitForOfflineCopy(page);
    await context.setOffline(true);
    await page.reload();
    await page.getByRole('textbox').first().fill('one two three');
    await expect(page.locator('.stats')).toContainText('3');
    // Control: a page never visited is not available, so offline mode is really on.
    const unvisited = await page.goto('/en/pdf-merge/').then(
      (r) => r?.ok() ?? false,
      () => false,
    );
    expect(unvisited).toBe(false);
    await context.setOffline(false);
  });
});

test('an image tool keeps working offline after one use', async ({ page, context }) => {
  await page.goto('/en/image-compress/');
  await waitForOfflineCopy(page);
  await page.locator('input[type="file"]').setInputFiles(png);
  await runTool(page);
  await expect(page.locator('.file .fst')).toHaveText('Done', { timeout: 30_000 });

  await context.setOffline(true);
  await page.reload();
  await page.locator('input[type="file"]').setInputFiles(png);
  await runTool(page);
  await expect(page.locator('.file .fst')).toHaveText('Done', { timeout: 30_000 });
  await context.setOffline(false);
});

test('the web app manifest and icons are served', async ({ request }) => {
  const res = await request.get('/manifest.webmanifest');
  expect(res.ok()).toBe(true);
  const manifest = (await res.json()) as { name: string; icons: { src: string }[] };
  expect(manifest.name).toBe(site.name);
  for (const icon of manifest.icons) expect((await request.get(icon.src)).ok()).toBe(true);
});
