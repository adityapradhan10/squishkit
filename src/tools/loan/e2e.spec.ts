import { expect, test } from '../../../e2e/fixtures';

test('loan: payment, schedule by year and CSV download', async ({ page }) => {
  await page.goto('/en/loan/?amount=200000&rate=6&term=30');
  await expect(page.locator('.kv-table tr.is-primary td')).toHaveText('1,199.10');
  await expect(page.getByTestId('schedule').locator('tbody tr')).toHaveCount(30);
  await page.getByRole('textbox', { name: 'Extra payment each month' }).fill('200');
  await page.getByRole('textbox', { name: 'Extra payment each month' }).press('Tab');
  await expect(page.locator('.kv-table tr', { hasText: 'Interest saved' })).toBeVisible();
  const rows = await page.getByTestId('schedule').locator('tbody tr').count();
  expect(rows).toBeLessThan(30);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download every month (CSV)' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('loan-schedule.csv');
});
