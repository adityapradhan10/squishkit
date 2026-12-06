import { PDFDocument } from '@cantoo/pdf-lib';
import { expect, test } from '../../../e2e/fixtures';

const fixture = (name: string) => new URL(`./fixtures/${name}`, import.meta.url).pathname;

test('images-to-pdf: JPEG, PNG and WebP into one PDF', async ({ page }) => {
  await page.goto('/en/images-to-pdf/');
  await page.locator('input[type="file"]').setInputFiles([fixture('photo.jpg'), fixture('alpha.png'), fixture('camera.webp')]);
  await expect(page.locator('.files .file')).toHaveCount(3);
  await page.getByLabel('Page size').selectOption('image');
  await page.getByRole('button', { name: /Make PDF/ }).click();
  const out = page.locator('.files.outputs .file');
  await expect(out).toContainText('images.pdf', { timeout: 20_000 });
  const download = page.waitForEvent('download');
  await out.getByRole('button', { name: 'Download' }).click();
  const file = await download;
  const bytes = Buffer.concat(await (await file.createReadStream()).toArray());
  const doc = await PDFDocument.load(bytes);
  expect(doc.getPageCount()).toBe(3);
  // The sideways photo (48 × 32, EXIF orientation 6) gets an upright page.
  expect(doc.getPage(0).getSize()).toEqual({ width: 24 + 36, height: 36 + 36 });
});

test('images-to-pdf: names the damaged image', async ({ page }) => {
  await page.goto('/en/images-to-pdf/');
  await page.locator('input[type="file"]').setInputFiles([fixture('photo.jpg'), fixture('corrupt.jpg')]);
  await expect(page.locator('.files .file')).toHaveCount(2);
  await page.keyboard.press('Control+Enter');
  await expect(page.getByRole('alert').filter({ hasText: 'Image 2' })).toBeVisible({ timeout: 20_000 });
});
