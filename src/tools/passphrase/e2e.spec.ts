import { expect, test } from '../../../e2e/fixtures';

test('passphrase: words, separator, strength', async ({ page }) => {
  await page.goto('/en/passphrase/');
  const items = page.locator('[data-testid=results] code');
  await expect(items).toHaveCount(5);
  await expect(page.getByTestId('strength')).toHaveText('Strong · about 77 bits each');

  await page.locator('label', { hasText: 'Space' }).click();
  await page.getByText('Capitalize each word').click();
  for (const p of await items.allTextContents()) {
    const words = p.split(' ');
    expect(words).toHaveLength(6);
    for (const w of words) expect(w).toMatch(/^[A-Z][a-z-]+$/);
  }
  await page.getByRole('textbox', { name: 'Number of words' }).fill('8');
  await page.getByRole('textbox', { name: 'Number of words' }).press('Tab');
  await expect(page.getByTestId('strength')).toHaveText('Very strong · about 103 bits each');
});
