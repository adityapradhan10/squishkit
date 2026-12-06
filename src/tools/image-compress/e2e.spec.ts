import { readFileSync } from 'node:fs';
import { expect, runTool, test } from '../../../e2e/fixtures';

const fixture = (name: string) => new URL(`./fixtures/${name}`, import.meta.url).pathname;

test('image-compress: compresses, converts and compares', async ({ page, browserName }) => {
  await page.goto('/en/image-compress/');
  await page.locator('input[type="file"]').setInputFiles(fixture('gradient.png'));
  const row = page.locator('.file', { hasText: 'gradient.png' });
  await runTool(page);
  await expect(row.locator('.fst')).toHaveText('Done', { timeout: 30_000 });
  await expect(page.locator('.compare img')).toHaveCount(2);

  await page.locator('label', { hasText: 'WebP' }).click();
  await runTool(page);
  await expect(row.locator('.fst')).toHaveText('Done', { timeout: 30_000 });
  if (browserName === 'firefox') {
    // Firefox saves a WebP and then opens the saved file in a tab (its default for types it can
    // show), so Playwright reports a new page instead of a download.
    const opened = page.context().waitForEvent('page');
    await row.getByRole('button', { name: 'Download' }).click({ noWaitAfter: true });
    expect((await opened).url()).toMatch(/\/gradient\.webp$/);
  } else {
    const download = page.waitForEvent('download');
    await row.getByRole('button', { name: 'Download' }).click();
    expect((await download).suggestedFilename()).toBe('gradient.webp');
    await expect(row.locator('.fmeta .saved')).toBeVisible();
  }
});

test('image-compress: transparent PNG to JPEG and AVIF', async ({ page }) => {
  await page.goto('/en/image-compress/');
  await page.locator('input[type="file"]').setInputFiles(fixture('alpha.png'));
  await page.getByText('Settings').waitFor();
  await page.locator('label', { hasText: 'AVIF' }).click();
  const row = page.locator('.file', { hasText: 'alpha.png' });
  await runTool(page);
  await expect(row.locator('.fst')).toHaveText('Done', { timeout: 60_000 });
  await page.locator('label', { hasText: 'JPEG' }).click();
  await runTool(page);
  await expect(row.locator('.fst')).toHaveText('Done', { timeout: 30_000 });
});

test('image-compress: the result never carries the original metadata', async ({ page }) => {
  // A small photo full of EXIF/XMP (GPS, camera, author). Whether the re-encoded file or the original
  // wins, none of it may come back.
  const photo = new URL('../image-strip-metadata/fixtures/photo.jpg', import.meta.url).pathname;
  await page.goto('/en/image-compress/');
  await page.locator('input[type="file"]').setInputFiles(photo);
  await page.getByText('Settings').waitFor();
  for (const quality of ['End', 'Home']) {
    await page.getByRole('slider', { name: 'Quality' }).press(quality);
    await runTool(page);
    const download = page.waitForEvent('download');
    await page.locator('.file', { hasText: 'photo.jpg' }).getByRole('button', { name: 'Download' }).click();
    const bytes = readFileSync((await (await download).path())!);
    for (const s of ['Canon', 'Jane Example', 'xmpmeta', 'GPS']) expect(bytes.includes(s), `${s} at quality ${quality}`).toBe(false);
  }
});

test.describe('damaged input', () => {
  // The JPEG decoder prints what is wrong with the file; that is expected here.
  test.use({ allowErrors: [/JPEG/] });

  test('image-compress: rejects wrong types and reports damaged files', async ({ page }) => {
    await page.goto('/en/image-compress/');
    await page.locator('input[type="file"]').setInputFiles([
      { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') },
      { name: 'corrupt.jpg', mimeType: 'image/jpeg', buffer: readFileSync(fixture('corrupt.jpg')) },
    ]);
    await expect(page.getByText('“notes.txt” isn’t a file type this tool can open.')).toBeVisible();
    const row = page.locator('.file', { hasText: 'corrupt.jpg' });
    await runTool(page);
    await expect(row.locator('.err-msg')).toContainText('couldn’t be read', { timeout: 30_000 });
  });
});
