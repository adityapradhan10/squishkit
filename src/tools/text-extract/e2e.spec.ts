import { expect, test } from '../../../e2e/fixtures';

test('text-extract: lists emails, then links, with counts', async ({ page }) => {
  await page.goto('/en/text-extract/');
  await page.getByRole('textbox', { name: 'Text' }).fill('Mail a@x.io, A@x.io and b@y.org. Site: https://example.com/page.');
  const out = page.getByRole('textbox', { name: 'Emails' });
  await expect(out).toHaveValue('a@x.io\nb@y.org');
  await expect(page.getByTestId('found')).toHaveText('2 found');
  await page.locator('label', { hasText: 'Remove duplicates' }).click();
  await expect(out).toHaveValue('a@x.io\nA@x.io\nb@y.org');
  await page.locator('label', { hasText: /^Links/ }).click();
  await expect(page.getByRole('textbox', { name: 'Links' })).toHaveValue('https://example.com/page');
});
