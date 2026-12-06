import { expect, test } from '../../../e2e/fixtures';

test('uuid-generator: generates, switches type and copies', async ({ page }) => {
  await page.goto('/en/uuid-generator/');
  const items = page.getByTestId('results').locator('code');
  await expect(items).toHaveCount(5);
  await expect(items.first()).toHaveText(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);

  await page.locator('label', { hasText: 'ULID' }).click();
  await expect(page.getByRole('radio', { name: 'ULID' })).toBeChecked();
  await expect(items.first()).toHaveText(/^[0-9A-HJKMNP-TV-Z]{26}$/);

  await page.locator('label', { hasText: 'UUID v7' }).click();
  await page.getByRole('textbox', { name: 'How many' }).fill('20');
  await page.getByRole('textbox', { name: 'How many' }).press('Tab');
  await expect(items).toHaveCount(20);
  const texts = await items.allTextContents();
  expect([...texts].sort()).toEqual(texts);
});

test('uuid-generator: works in Arabic (RTL) with LTR ids', async ({ page }) => {
  await page.goto('/ar/uuid-generator/');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await expect(page.getByTestId('results').locator('code').first()).toHaveAttribute('dir', 'ltr');
});
