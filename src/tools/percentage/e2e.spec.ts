import { expect, test } from '../../../e2e/fixtures';

test('percentage: answers each question and keeps it in the link', async ({ page }) => {
  await page.goto('/en/percentage/');
  const primary = page.locator('.kv-table tr.is-primary td');
  await expect(primary).toHaveText('12');
  await page.locator('label', { hasText: 'Percentage change from X to Y' }).click();
  await page.getByRole('textbox', { name: 'From (X)' }).fill('80');
  await page.getByRole('textbox', { name: 'To (Y)' }).fill('100');
  await page.getByRole('textbox', { name: 'To (Y)' }).press('Tab');
  await expect(primary).toHaveText('25%');
  await expect(page).toHaveURL(/mode=change/);
  await page.getByRole('textbox', { name: 'From (X)' }).fill('0');
  await page.getByRole('textbox', { name: 'From (X)' }).press('Tab');
  await expect(page.getByRole('alert')).toContainText('divide by zero');

  // A shared link opens the same calculation.
  await page.goto('/en/percentage/?mode=whatPercent&a=1&b=3');
  await expect(primary).toHaveText('33.33333333%');
});

test('percentage: Spanish number format', async ({ page }) => {
  await page.goto('/es/percentage/?a=12.5&b=1000');
  await expect(page.locator('.kv-table tr.is-primary td')).toHaveText('125');
  await expect(page.getByRole('textbox', { name: 'Porcentaje (X)' })).toHaveValue('12,5');
});
