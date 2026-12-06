import { expect, test } from '../../../e2e/fixtures';

test('timestamp: converts seconds, milliseconds and dates in a chosen zone', async ({ page }) => {
  await page.goto('/en/timestamp/');
  const row = (key: string) => page.getByTestId('copy-list').locator(`li[data-key="${key}"] .copy-value`);
  // Starts at the current time.
  await expect(row('s')).toHaveText(/^\d{10}$/);
  await page.getByRole('combobox', { name: 'Time zone', exact: true }).selectOption('Asia/Kolkata');
  const input = page.getByRole('textbox', { name: 'Timestamp or date' });
  await input.fill('1733326200');
  await expect(row('iso')).toHaveText('2024-12-04T15:30:00.000Z');
  await expect(row('isoZone')).toHaveText('2024-12-04T21:00:00.000+05:30');
  await expect(page.getByTestId('detected')).toHaveText('Read as seconds.');
  await input.fill('1733326200000');
  await expect(page.getByTestId('detected')).toHaveText('Read as milliseconds.');
  await expect(row('s')).toHaveText('1733326200');
  await input.fill('2024-12-04T15:30:00Z');
  await expect(row('ms')).toHaveText('1733326200000');
  await input.fill('soon');
  await expect(page.getByText('Not a timestamp or a date')).toBeVisible();
});
