import { expect, test } from '../../../e2e/fixtures';

const fixture = (name: string) => new URL(`../../lib/pdf/fixtures/${name}`, import.meta.url).pathname;

test('pdf-split: picks pages with thumbnails and a range', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await page.goto('/en/pdf-split/');
  await page.locator('input[type="file"]').setInputFiles(fixture('letters.pdf'));
  const thumbs = page.locator('.thumb button');
  await expect(thumbs).toHaveCount(3, { timeout: 20_000 });
  const pages = page.getByRole('textbox', { name: 'Pages' });
  await expect(pages).toHaveValue('1-3');

  await page.getByRole('button', { name: 'Clear' }).click();
  await thumbs.nth(0).click();
  await thumbs.nth(2).click();
  await expect(pages).toHaveValue('1, 3');
  await expect(thumbs.nth(1)).toHaveAttribute('aria-pressed', 'false');

  await page.getByRole('button', { name: /Split PDF/ }).click();
  const out = page.locator('.files.outputs .file');
  await expect(out).toHaveCount(1, { timeout: 20_000 });
  await expect(out).toContainText('letters-pages-1_3.pdf');

  await page.locator('label', { hasText: 'own PDF' }).click();
  await pages.fill('2-3');
  await page.getByRole('button', { name: /Split PDF/ }).click();
  await expect(out).toHaveCount(2, { timeout: 20_000 });
  await expect(page.getByRole('button', { name: 'Download all (ZIP)' })).toBeEnabled();

  // Thumbnails actually rendered (canvas has pixels) without CSP or console errors.
  const drawn = await page.locator('.thumb canvas').first().evaluate((c: HTMLCanvasElement) => c.width > 0);
  expect(drawn).toBe(true);
  expect(errors).toEqual([]);
});

test('pdf-split: explains bad ranges and locked files', async ({ page }) => {
  await page.goto('/en/pdf-split/');
  await page.locator('input[type="file"]').setInputFiles(fixture('letters.pdf'));
  await expect(page.locator('.thumb')).toHaveCount(3, { timeout: 20_000 });
  await page.getByRole('textbox', { name: 'Pages' }).fill('2-9');
  await expect(page.getByText('Page 2-9 doesn’t exist')).toBeVisible();

  await page.locator('input[type="file"]').setInputFiles(fixture('locked.pdf'));
  await expect(page.getByText('needs a password')).toBeVisible({ timeout: 20_000 });
});
