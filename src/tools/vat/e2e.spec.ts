import { expect, test } from '../../../e2e/fixtures';

test('vat: adds and removes tax at a typed rate', async ({ page }) => {
  await page.goto('/en/vat/');
  const primary = page.locator('.kv-table tr.is-primary td');
  await expect(primary).toHaveText('120.00');
  await page.locator('label', { hasText: 'A price including tax' }).click();
  await page.getByRole('textbox', { name: 'Price including tax' }).fill('118');
  await page.getByRole('textbox', { name: 'Tax rate' }).fill('18');
  await page.getByRole('textbox', { name: 'Tax rate' }).press('Tab');
  await page.getByRole('combobox', { name: 'Currency' }).selectOption('INR');
  await expect(primary).toHaveText('₹100.00');
});
