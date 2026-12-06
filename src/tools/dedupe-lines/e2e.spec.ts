import { expect, test } from '../../../e2e/fixtures';

test('dedupe-lines: removes duplicates and switches modes', async ({ page }) => {
  await page.goto('/en/dedupe-lines/');
  await page.getByRole('textbox', { name: 'Lines' }).fill('b\na\nB\na\nc');
  const out = page.getByRole('textbox', { name: 'Output' });
  await expect(out).toHaveValue('b\na\nB\nc');
  await expect(page.getByTestId('summary')).toHaveText('5 lines → 4 kept, 1 removed');
  await page.locator('label', { hasText: 'Ignore upper and lower case' }).click();
  await expect(out).toHaveValue('b\na\nc');
  await page.locator('label', { hasText: 'A → Z' }).click();
  await expect(out).toHaveValue('a\nb\nc');
  await page.locator('label', { hasText: 'Only lines that repeat' }).click();
  await expect(out).toHaveValue('a\nb');
});
