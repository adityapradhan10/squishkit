/**
 * Makes the home page demo honest: the "before" image is a real JPEG and the "after" image is
 * what our own Compress images tool produces from it with its default settings. Sizes shown on
 * the home page are read from these files at build time.
 *
 * Needs a built site served locally: `pnpm build && pnpm preview`, then
 * `pnpm tsx scripts/hero-sample.ts`. Output is committed (public/hero/).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const root = new URL('../', import.meta.url).pathname;
const base = process.argv[2] ?? 'http://127.0.0.1:4322';
const svg = readFileSync(new URL('./hero-sample.svg', import.meta.url), 'utf8');

const browser = await chromium.launch();
const page = await browser.newPage();
// 1. The original: our illustration rendered at 1200×750 and saved as a high-quality JPEG,
//    as a camera or phone would.
const jpeg = await page.evaluate(async (src) => {
  const img = new Image();
  img.src = `data:image/svg+xml;base64,${btoa(src)}`;
  await img.decode();
  const c = new OffscreenCanvas(1200, 750);
  c.getContext('2d')!.drawImage(img, 0, 0, 1200, 750);
  return [...new Uint8Array(await (await c.convertToBlob({ type: 'image/jpeg', quality: 0.95 })).arrayBuffer())];
}, svg);
writeFileSync(`${root}public/hero/sample.jpg`, new Uint8Array(jpeg));

// 2. The result: run it through the real tool with its defaults and keep the download.
await page.goto(`${base}/en/image-compress/`);
await page.locator('input[type="file"]').setInputFiles(`${root}public/hero/sample.jpg`);
const row = page.locator('.file', { hasText: 'sample.jpg' });
await row.locator('.fst').getByText('Done').waitFor({ timeout: 60_000 });
const download = page.waitForEvent('download');
await row.getByRole('button', { name: 'Download' }).click();
await (await download).saveAs(`${root}public/hero/sample-compressed.jpg`);
await browser.close();
console.log('hero sample written to public/hero/');
