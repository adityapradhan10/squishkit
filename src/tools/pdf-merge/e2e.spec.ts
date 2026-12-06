import { expect, test } from '../../../e2e/fixtures';

const fixture = (name: string) => new URL(`../../lib/pdf/fixtures/${name}`, import.meta.url).pathname;

test('pdf-merge: merges in the chosen order', async ({ page }) => {
  await page.goto('/en/pdf-merge/');
  await page.locator('input[type="file"]').setInputFiles([fixture('letters.pdf'), fixture('numbers.pdf')]);
  await page.getByRole('button', { name: '↑ numbers.pdf' }).click();
  await expect(page.locator('.files .file').first()).toContainText('numbers.pdf');
  await page.getByRole('button', { name: /Merge PDFs/ }).click();
  const out = page.locator('.files.outputs .file');
  await expect(out).toContainText('numbers-merged.pdf', { timeout: 20_000 });
  const download = page.waitForEvent('download');
  await out.getByRole('button', { name: 'Download' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('numbers-merged.pdf');
  const text = Buffer.concat(await (await file.createReadStream()).toArray()).toString('latin1');
  expect(text.startsWith('%PDF-')).toBe(true);
  expect(text).not.toContain('fixture'); // source titles are not carried over
});

test('pdf-merge: explains password-protected files', async ({ page }) => {
  await page.goto('/en/pdf-merge/');
  await page.locator('input[type="file"]').setInputFiles([fixture('letters.pdf'), fixture('locked.pdf')]);
  await expect(page.locator('.files .file')).toHaveCount(2);
  await page.keyboard.press('Control+Enter');
  await expect(page.getByRole('alert').filter({ hasText: 'password' })).toBeVisible({ timeout: 20_000 });
});
