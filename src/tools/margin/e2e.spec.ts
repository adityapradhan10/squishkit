import { expect, test } from '../../../e2e/fixtures';

test('margin: margin from price, price from margin, with a currency', async ({ page }) => {
  await page.goto('/en/margin/');
  const row = (label: string) => page.locator('.kv-table tr', { has: page.locator('th', { hasText: new RegExp(`^${label}$`) }) }).locator('td');
  await expect(row('Margin')).toHaveText('25%');
  await expect(row('Markup')).toHaveText('33.33%');
  await page.locator('label', { hasText: 'Cost and the margin I want' }).click();
  await page.getByRole('textbox', { name: 'Margin' }).fill('40');
  await page.getByRole('textbox', { name: 'Margin' }).press('Tab');
  await page.getByRole('combobox', { name: 'Currency' }).selectOption('EUR');
  await expect(row('Selling price')).toHaveText('€125.00');
  await page.getByRole('textbox', { name: 'Margin' }).fill('100');
  await page.getByRole('textbox', { name: 'Margin' }).press('Tab');
  await expect(page.getByRole('alert')).toContainText('below 100%');
});
