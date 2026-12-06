import { expect, test } from '../../../e2e/fixtures';

test('text-diff: shows line changes and word highlights', async ({ page }) => {
  await page.goto('/en/text-diff/');
  await page.getByRole('textbox', { name: 'Original' }).fill('alpha\nthe quick fox\ngamma\n');
  await page.getByRole('textbox', { name: 'Changed' }).fill('alpha\nthe slow fox\ngamma\ndelta\n');
  const diff = page.getByTestId('diff');
  await expect(diff.locator('ins')).toContainText(['slow', 'delta']);
  await expect(diff.locator('del')).toContainText(['quick']);
  await expect(page.getByText('+2 lines')).toBeVisible();

  await page.locator('label', { hasText: 'Characters' }).click();
  await expect(diff.locator('ins').first()).toBeVisible();

  await page.getByRole('textbox', { name: 'Changed' }).fill('alpha\nthe quick fox\ngamma\n');
  await page.locator('label', { hasText: 'Lines' }).click();
  await expect(page.getByText('The texts are identical')).toBeVisible();
});
