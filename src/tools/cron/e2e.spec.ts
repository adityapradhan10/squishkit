import { expect, test } from '../../../e2e/fixtures';

test('cron: explains, checks fields and lists next runs', async ({ page }) => {
  await page.goto('/en/cron/');
  const input = page.getByRole('textbox', { name: 'Cron expression' });
  await expect(page.getByTestId('sentence')).toHaveText('At 09:00 AM, Monday through Friday');
  await expect(page.getByTestId('runs').locator('li')).toHaveCount(10);

  await page.getByRole('combobox', { name: 'Time zone' }).selectOption('UTC');
  await input.fill('*/15 9-17 * * MON-FRI');
  await expect(page.getByTestId('sentence')).toHaveText('Every 15 minutes, between 09:00 AM and 05:59 PM, Monday through Friday');
  await expect(page.getByTestId('fields')).toContainText('MON-FRI');
  await expect(page.getByRole('heading', { name: 'Next runs (UTC)' })).toBeVisible();

  await input.fill('0 25 * * *');
  await expect(page.getByText('Hour “25” isn’t valid. Allowed: 0–23.')).toBeVisible();
  await input.fill('0 0 30 2 *');
  await expect(page.getByText('This schedule never runs')).toBeVisible();

  await page.getByRole('button', { name: 'Every 5 minutes' }).click();
  await expect(input).toHaveValue('*/5 * * * *');
  await expect(page.getByTestId('sentence')).toHaveText('Every 5 minutes');
});

test('cron: sentence in Spanish with a 24-hour clock; Hindi says it is English', async ({ page }) => {
  await page.goto('/es/cron/');
  await expect(page.getByTestId('sentence')).toContainText('09:00');
  await expect(page.getByTestId('sentence')).toContainText('lunes');
  await page.goto('/hi/cron/');
  await expect(page.getByTestId('sentence')).toContainText('Monday');
  await expect(page.getByText('उसे लिखने वाली लाइब्रेरी में अभी हिंदी नहीं है')).toBeVisible();
});
