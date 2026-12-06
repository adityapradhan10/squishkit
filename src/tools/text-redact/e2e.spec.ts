import { expect, test } from '../../../e2e/fixtures';

test('text-redact: hides personal data and your own words', async ({ page }) => {
  await page.goto('/en/text-redact/');
  await page.getByRole('textbox', { name: 'Text' }).fill('Ada (ada@example.com) paid with 4111 1111 1111 1111.');
  const out = page.getByRole('textbox', { name: 'Output' });
  await expect(out).toHaveValue('Ada ([EMAIL]) paid with [CARD].');
  await expect(page.getByTestId('total')).toHaveText('2 items hidden');
  await page.getByRole('textbox', { name: 'Also hide these words' }).fill('ada');
  await expect(out).toHaveValue('[REDACTED] ([EMAIL]) paid with [CARD].');
  await page.locator('label', { hasText: 'Email addresses' }).click();
  await page.locator('label', { hasText: 'Blocks' }).click();
  await expect(out).toHaveValue('███ (███@example.com) paid with ████ ████ ████ ████.');
});
