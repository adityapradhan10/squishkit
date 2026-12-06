import { expect, test } from '../../../e2e/fixtures';

test('number-base: converts between bases with prefixes and big numbers', async ({ page }) => {
  await page.goto('/en/number-base/');
  const row = (key: string) => page.getByTestId('copy-list').locator(`li[data-key="${key}"] code`);
  await expect(row('b2')).toHaveText('11111111');
  await page.getByRole('textbox', { name: 'Number' }).fill('0xdead_beef');
  await expect(row('b10')).toHaveText('3735928559');
  await page.locator('label', { hasText: 'Group digits' }).click();
  await expect(row('b2')).toHaveText('1101 1110 1010 1101 1011 1110 1110 1111');
  await page.getByRole('textbox', { name: 'Number' }).fill('-1');
  await expect(row('tc2')).toHaveText('11111111');
  await page.getByRole('textbox', { name: 'Number' }).fill('12x');
  await expect(page.getByText('Character 3 isn’t a digit in this base.')).toBeVisible();
});
