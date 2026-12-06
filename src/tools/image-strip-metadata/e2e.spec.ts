import { expect, test } from '../../../e2e/fixtures';

const fixture = (name: string) => new URL(`./fixtures/${name}`, import.meta.url).pathname;

test('image-strip-metadata: shows and removes GPS, camera and text', async ({ page }) => {
  await page.goto('/en/image-strip-metadata/');
  await page.locator('input[type="file"]').setInputFiles([fixture('photo.jpg'), fixture('drawing.png'), fixture('camera.webp')]);
  for (const name of ['photo.jpg', 'drawing.png', 'camera.webp']) {
    await expect(page.locator('.file', { hasText: name }).locator('.fst')).toHaveText('Done', { timeout: 15_000 });
  }
  const found = page.locator('.found');
  await expect(found).toContainText('Found in photo.jpg');
  await expect(found).toContainText('48.85820, 2.29450');
  await expect(found).toContainText('Canon EOS R5');
  await expect(found).toContainText('April 30, 2024');
  await expect(page.locator('.found .warn')).toBeVisible();

  await page.locator('.file', { hasText: 'drawing.png' }).getByRole('button', { name: 'drawing.png', exact: true }).click();
  await expect(found).toContainText('Software, parameters');

  const download = page.waitForEvent('download');
  await page.locator('.file', { hasText: 'photo.jpg' }).getByRole('button', { name: 'Download' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('photo.jpg');
  const bytes = await (await file.createReadStream()).toArray();
  const out = Buffer.concat(bytes);
  expect(out.includes('Canon')).toBe(false);
  expect(out.includes('Exif')).toBe(true); // orientation kept by default
  // The cleaned file still decodes, and the kept rotation (90°) is applied: 48×32 shows as 32×48.
  const size = await page.evaluate(async (b64) => {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/jpeg' }));
    return [bmp.width, bmp.height];
  }, out.toString('base64'));
  expect(size).toEqual([32, 48]);
});

test('image-strip-metadata: reports a damaged file', async ({ page }) => {
  await page.goto('/en/image-strip-metadata/');
  await page.locator('input[type="file"]').setInputFiles({ name: 'broken.jpg', mimeType: 'image/jpeg', buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 1, 2]) });
  await expect(page.locator('.file', { hasText: 'broken.jpg' }).locator('.err-msg')).toContainText('damaged');
});
