import { expect, test } from '../../../e2e/fixtures';

test('url-encode: encodes, decodes and points at broken input', async ({ page }) => {
  await page.goto('/en/url-encode/');
  await page.getByRole('textbox', { name: 'Text to encode' }).fill('a b&c=é');
  const out = page.getByRole('textbox', { name: 'Output' });
  await expect(out).toHaveValue('a%20b%26c%3D%C3%A9');
  await page.locator('label', { hasText: 'Form data' }).click();
  await expect(out).toHaveValue('a+b%26c%3D%C3%A9');
  await page.locator('label', { hasText: /^Decode$/ }).click();
  await page.getByRole('textbox', { name: 'Text to decode' }).fill('a+b%26c%3D%C3%A9');
  await expect(out).toHaveValue('a b&c=é');
  await page.getByRole('textbox', { name: 'Text to decode' }).fill('50%');
  await expect(page.getByRole('alert')).toHaveText('Broken % sequence at character 3.');
});
