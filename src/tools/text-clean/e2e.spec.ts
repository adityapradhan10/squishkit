import { expect, test } from '../../../e2e/fixtures';

test('text-clean: cleans live and reports what changed', async ({ page }) => {
  await page.goto('/en/text-clean/');
  await page.getByRole('textbox', { name: 'Text' }).fill('  “Hi”  there\u200B!  \n\n\n\nnext');
  const out = page.getByRole('textbox', { name: 'Output' });
  await expect(out).toHaveValue('“Hi” there!\n\nnext');
  await expect(page.getByTestId('changes')).toContainText('1 hidden character removed');
  await page.locator('label', { hasText: 'Smart quotes' }).click();
  await expect(out).toHaveValue('"Hi" there!\n\nnext');
  await page.locator('label', { hasText: 'Remove all' }).click();
  await expect(out).toHaveValue('"Hi" there!\nnext');
});
