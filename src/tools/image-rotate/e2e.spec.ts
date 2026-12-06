import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { expect, runTool, test } from '../../../e2e/fixtures';
import { jpegOrientation } from '../../lib/image/jpeg';
import { straighten } from './logic';

// Playwright's trace recorder fetches a broken blob: image for its snapshot, which our CSP blocks and
// the guard reports. The page itself makes no such request (checked with tracing off), so no tracing here.
test.use({ trace: 'off' });

const fixture = (name: string) => new URL(`./fixtures/${name}`, import.meta.url).pathname;

/** Size and some pixels of an image file, decoded by the browser (EXIF orientation applied). */
async function pixels(page: Page, path: string, points: [number, number][]) {
  const bytes = [...readFileSync(path)];
  return page.evaluate(
    async ({ bytes, points }: { bytes: number[]; points: [number, number][] }) => {
      const bmp = await createImageBitmap(new Blob([new Uint8Array(bytes)]));
      const c = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d')!;
      c.drawImage(bmp, 0, 0);
      return { size: [bmp.width, bmp.height], px: points.map(([x, y]) => [...c.getImageData(x, y, 1, 1).data]) };
    },
    { bytes, points },
  );
}

test('image-rotate: turns, flips and straightens pixels exactly', async ({ page }) => {
  await page.goto('/en/image-rotate/');
  await page.locator('input[type="file"]').setInputFiles(fixture('gradient.png'));
  const row = page.locator('.file', { hasText: 'gradient.png' });
  await runTool(page);
  await expect(row.locator('.fmeta')).toContainText('320×200', { timeout: 30_000 });

  await page.getByRole('button', { name: 'Rotate right 90°' }).click();
  await page.getByRole('button', { name: 'Flip horizontally' }).click();
  await runTool(page);
  await expect(row.locator('.fmeta')).toContainText('200×320', { timeout: 30_000 });
  let download = page.waitForEvent('download');
  await row.getByRole('button', { name: 'Download' }).click();
  let file = await download;
  expect(file.suggestedFilename()).toBe('gradient-rotated.png');
  // Right turn then mirror = transpose: output (x, y) is input (y, x).
  const src = await pixels(page, fixture('gradient.png'), [
    [0, 0],
    [319, 0],
    [0, 199],
  ]);
  const out = await pixels(page, (await file.path())!, [
    [0, 0],
    [0, 319],
    [199, 0],
  ]);
  expect(out.size).toEqual([200, 320]);
  expect(out.px).toEqual(src.px);

  await page.getByRole('textbox', { name: 'Angle' }).fill('10');
  await page.getByRole('textbox', { name: 'Angle' }).press('Tab');
  const s = straighten(200, 320, 10, 'crop');
  await runTool(page);
  await expect(row.locator('.fmeta')).toContainText(`${s.width}×${s.height}`, { timeout: 30_000 });
  await page.locator('label', { hasText: 'Keep the whole image' }).click();
  await runTool(page);
  const e = straighten(200, 320, 10, 'expand');
  await expect(row.locator('.fmeta')).toContainText(`${e.width}×${e.height}`, { timeout: 30_000 });
  download = page.waitForEvent('download');
  await row.getByRole('button', { name: 'Download' }).click();
  file = await download;
  const corner = await pixels(page, (await file.path())!, [[0, 0]]);
  expect(corner.px[0]![3]).toBe(0); // the empty corner is transparent
});

test('image-rotate: a JPEG is turned losslessly by its orientation tag', async ({ page }) => {
  await page.goto('/en/image-rotate/');
  const input = fixture('photo.jpg');
  const before = await pixels(page, input, []);
  await page.locator('input[type="file"]').setInputFiles(input);
  const row = page.locator('.file', { hasText: 'photo.jpg' });
  await runTool(page);
  await expect(row.locator('.fmeta')).toContainText(`${before.size[0]}×${before.size[1]} · lossless`, { timeout: 30_000 });
  await page.getByRole('button', { name: 'Rotate left 90°' }).click();
  await runTool(page);
  await expect(row.locator('.fmeta')).toContainText(`${before.size[1]}×${before.size[0]} · lossless`, { timeout: 30_000 });
  const download = page.waitForEvent('download');
  await row.getByRole('button', { name: 'Download' }).click();
  const path = (await (await download).path())!;
  const bytes = readFileSync(path);
  const original = readFileSync(input);
  // Stored sideways (6), turned left: now upright (1), same size, same image data.
  expect(jpegOrientation(original)).toBe(6);
  expect(jpegOrientation(bytes)).toBe(1);
  expect(bytes.length).toBe(original.length);
  expect(Buffer.compare(bytes.subarray(-1000), original.subarray(-1000))).toBe(0);
  const after = await pixels(page, path, []);
  expect(after.size).toEqual([before.size[1], before.size[0]]);

  // Straightening has to re-encode.
  await page.getByRole('textbox', { name: 'Angle' }).fill('-2.5');
  await page.getByRole('textbox', { name: 'Angle' }).press('Tab');
  await expect(page.getByText('needs re-encoding')).toBeVisible();
  await runTool(page);
  await expect(row.locator('.fmeta')).not.toContainText('lossless', { timeout: 30_000 });
  await expect(row.locator('.fst')).toHaveText('Done', { timeout: 30_000 });
});

test.describe('damaged input', () => {
  test.use({ allowErrors: [/JPEG/] });
  test('image-rotate: a corrupt JPEG is reported, not passed through', async ({ page }) => {
    await page.goto('/en/image-rotate/');
    await page.locator('input[type="file"]').setInputFiles(fixture('corrupt.jpg'));
    await runTool(page);
    await expect(page.locator('.file', { hasText: 'corrupt.jpg' }).getByRole('alert')).toContainText('couldn’t be read', {
      timeout: 30_000,
    });
  });
});
