import { expect, test } from '../../../e2e/fixtures';

test('date-diff: time between dates and adding months', async ({ page }) => {
  await page.goto('/en/date-diff/?start=2020-01-31&end=2024-03-01');
  const primary = page.locator('.kv-table tr.is-primary td');
  await expect(primary).toHaveText('4 years, 1 month, 1 day');
  await expect(page.locator('.kv-table tr', { hasText: 'Total days' }).locator('td')).toHaveText('1,491 days');

  await page.locator('label', { hasText: 'Include the end date' }).click();
  await expect(page.getByLabel('Include the end date')).toBeChecked();
  await expect(primary).toHaveText('4 years, 1 month, 2 days');
  await expect(page).toHaveURL(/includeEnd=1/);

  await page.locator('label', { hasText: 'Add to or subtract from a date' }).click();
  await page.getByLabel('Date', { exact: true }).fill('2024-01-31');
  await page.getByRole('textbox', { name: 'Amount' }).fill('1');
  await page.getByRole('textbox', { name: 'Amount' }).press('Tab');
  await page.locator('label', { hasText: 'Months' }).click();
  await expect(primary).toHaveText('Thursday, February 29, 2024');
});

test('date-diff: empty dates mean today, and Arabic formatting', async ({ page }) => {
  await page.goto('/en/date-diff/');
  await expect(page.locator('.kv-table tr.is-primary td')).toHaveText('0 days');
  const today = await page.evaluate(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  });
  await expect(page.getByLabel('Start date')).toHaveValue(today);
  await expect(page.getByRole('button', { name: 'Today' }).first()).toBeDisabled();

  await page.goto('/ar/date-diff/?start=2024-12-02&end=2024-12-09');
  await expect(page.locator('.kv-table tr.is-primary td')).toHaveText('7 أيام');
});
