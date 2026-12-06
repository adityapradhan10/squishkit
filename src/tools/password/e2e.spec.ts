import { expect, test } from '../../../e2e/fixtures';

test('password: length, sets and strength', async ({ page }) => {
  await page.goto('/en/password/');
  const items = page.locator('[data-testid=results] code');
  await expect(items).toHaveCount(5);
  for (const p of await items.allTextContents()) expect(p).toHaveLength(20);
  await expect(page.getByTestId('strength')).toHaveText(/Very strong · about 131 bits each/);

  await page.getByRole('textbox', { name: 'Length' }).fill('8');
  await page.getByRole('textbox', { name: 'Length' }).press('Tab');
  await page.getByText('Symbols (!@#$…)').click();
  await page.getByText('Uppercase (A–Z)').click();
  for (const p of await items.allTextContents()) expect(p).toMatch(/^[a-z0-9]{8}$/);
  await expect(page.getByTestId('strength')).toHaveText(/Weak/);

  await page.getByText('Lowercase (a–z)').click();
  await page.getByRole('textbox', { name: 'Never use these characters' }).fill('0123456789');
  await expect(page.getByRole('alert')).toContainText('No characters left');
  await expect(items).toHaveCount(0);
});
