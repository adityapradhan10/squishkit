import { expect, runTool, test } from '../../../e2e/fixtures';

const fixture = (name: string) => new URL(`./fixtures/${name}`, import.meta.url).pathname;

test('image-resize: fits, scales and converts', async ({ page }) => {
  await page.goto('/en/image-resize/');
  await page.locator('input[type="file"]').setInputFiles(fixture('gradient.png'));
  const row = page.locator('.file', { hasText: 'gradient.png' });
  await runTool(page);
  // 320×200 is already inside 1920×1920, so "fit" keeps it.
  await expect(row.locator('.fmeta')).toContainText('320×200 → 320×200', { timeout: 30_000 });

  await page.locator('label', { hasText: 'Percentage' }).click();
  await runTool(page);
  await expect(row.locator('.fmeta')).toContainText('→ 160×100', { timeout: 30_000 });

  await page.locator('label', { hasText: 'Exact size' }).click();
  await page.getByRole('textbox', { name: 'Width' }).fill('64');
  await page.getByRole('textbox', { name: 'Width' }).press('Tab');
  await page.locator('label', { hasText: 'JPEG' }).click();
  await runTool(page);
  await expect(row.locator('.fmeta')).toContainText('→ 64×40', { timeout: 30_000 });
  const download = page.waitForEvent('download');
  await row.getByRole('button', { name: 'Download' }).click();
  expect((await download).suggestedFilename()).toBe('gradient-64x40.jpg');
});
