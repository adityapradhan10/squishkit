import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { expect, runTool, test } from '../../../e2e/fixtures';

// Playwright's trace recorder fetches a broken blob: image for its snapshot, which our CSP blocks and
// the guard reports. The page itself makes no such request (checked with tracing off), so no tracing here.
test.use({ trace: 'off' });

const fixture = (name: string) => new URL(`./fixtures/${name}`, import.meta.url).pathname;

/** Alpha of the downloaded image at a few points, decoded by the browser. */
async function alphaAt(page: Page, path: string, points: [number, number][]) {
  const bytes = [...readFileSync(path)];
  return page.evaluate(
    async ({ bytes, points }) => {
      const bmp = await createImageBitmap(new Blob([new Uint8Array(bytes)]));
      const c = new OffscreenCanvas(bmp.width, bmp.height).getContext('2d')!;
      c.drawImage(bmp, 0, 0);
      return { size: [bmp.width, bmp.height], alpha: points.map(([x, y]) => c.getImageData(x, y, 1, 1).data[3]) };
    },
    { bytes, points },
  );
}

test('image-crop: ratio, typed size, keyboard, drag, circle', async ({ page }) => {
  await page.goto('/en/image-crop/');
  await page.locator('input[type="file"]').setInputFiles(fixture('gradient.png'));
  const row = page.locator('.file', { hasText: 'gradient.png' });
  await page.locator('.crop-box').waitFor();
  await runTool(page);
  await expect(row.locator('.fmeta')).toContainText('320×200', { timeout: 30_000 });

  await page.getByLabel('Aspect ratio').selectOption('1:1');
  await expect(page.getByRole('textbox', { name: 'Width' })).toHaveValue('200');
  await expect(page.getByRole('textbox', { name: 'Left edge (X)' })).toHaveValue('60');
  await runTool(page);
  await expect(row.locator('.fmeta')).toContainText('200×200', { timeout: 30_000 });

  await page.getByRole('textbox', { name: 'Width' }).fill('100');
  await page.getByRole('textbox', { name: 'Width' }).press('Tab');
  await expect(page.getByRole('textbox', { name: 'Height' })).toHaveValue('100');
  await runTool(page);
  await expect(row.locator('.fmeta')).toContainText('100×100', { timeout: 30_000 });

  // After a run the result is shown; back to the crop box.
  await page.getByRole('button', { name: 'Edit', exact: true }).click();

  const box = page.getByRole('group', { name: 'Crop area' });
  await box.focus();
  await box.press('ArrowRight');
  await expect(page.getByRole('textbox', { name: 'Left edge (X)' })).toHaveValue('63');
  await box.press('Shift+ArrowDown');
  await expect(page.getByRole('textbox', { name: 'Height' })).toHaveValue('103');
  await expect(page.getByRole('textbox', { name: 'Width' })).toHaveValue('103');

  // Drag the bottom-right handle with the mouse: the ratio holds.
  const handle = page.locator('.crop-h[data-h="se"]');
  const hb = (await handle.boundingBox())!;
  await page.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
  await page.mouse.down();
  await page.mouse.move(hb.x + 400, hb.y + 30, { steps: 5 });
  await page.mouse.up();
  const w = Number(await page.getByRole('textbox', { name: 'Width' }).inputValue());
  expect(w).toBeGreaterThan(103);
  await expect(page.getByRole('textbox', { name: 'Height' })).toHaveValue(String(w));

  await page.locator('label', { hasText: 'Circle or oval' }).click();
  await expect(page.locator('label', { hasText: 'JPEG' })).toHaveAttribute('data-disabled', 'true');
  await runTool(page);
  await expect(row.locator('.fmeta')).toContainText(`${w}×${w}`, { timeout: 30_000 });
  const download = page.waitForEvent('download');
  await row.getByRole('button', { name: 'Download' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('gradient-cropped.png');
  const r = await alphaAt(page, (await file.path())!, [
    [0, 0],
    [Math.floor(w / 2), Math.floor(w / 2)],
  ]);
  expect(r.size).toEqual([w, w]);
  expect(r.alpha).toEqual([0, 255]);
});

test('image-crop: a sideways phone photo is cropped as it is shown', async ({ page }) => {
  await page.goto('/en/image-crop/');
  await page.locator('input[type="file"]').setInputFiles(fixture('photo.jpg'));
  const row = page.locator('.file', { hasText: 'photo.jpg' });
  await page.locator('.crop-box').waitFor();
  // The view and the output agree on the turned size.
  const shown = await page.locator('.crop-stage img').evaluate((img: HTMLImageElement) => `${img.naturalWidth}×${img.naturalHeight}`);
  await runTool(page);
  await expect(row.locator('.fmeta')).toContainText(shown);
  await page.getByLabel('Aspect ratio').selectOption('16:9');
  const w = Number(await page.getByRole('textbox', { name: 'Width' }).inputValue());
  const h = Number(await page.getByRole('textbox', { name: 'Height' }).inputValue());
  await runTool(page);
  await expect(row.locator('.fmeta')).toContainText(`${w}×${h}`, { timeout: 30_000 });
  const download = page.waitForEvent('download');
  await row.getByRole('button', { name: 'Download' }).click();
  expect((await download).suggestedFilename()).toBe('photo-cropped.jpg');
});

test.describe('damaged input', () => {
  // The JPEG decoder prints what is wrong with the file; that is expected here.
  test.use({ allowErrors: [/JPEG/] });
  test('image-crop: corrupt file fails cleanly', async ({ page }) => {
    await page.goto('/en/image-crop/');
    await page.locator('input[type="file"]').setInputFiles(fixture('corrupt.jpg'));
    await expect(page.getByText('can’t be shown for cropping')).toBeVisible({ timeout: 30_000 });
    await runTool(page);
    await expect(page.locator('.file', { hasText: 'corrupt.jpg' }).getByRole('alert')).toContainText('couldn’t be read', {
      timeout: 30_000,
    });
  });
});
