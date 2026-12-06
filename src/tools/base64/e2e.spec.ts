import { expect, test } from '../../../e2e/fixtures';

test('base64: encodes and decodes text in any language', async ({ page }) => {
  await page.goto('/en/base64/');
  await page.getByRole('textbox', { name: 'Text to encode' }).fill('héllo नमस्ते');
  const out = page.getByRole('textbox', { name: 'Output' });
  const encoded = Buffer.from('héllo नमस्ते').toString('base64');
  await expect(out).toHaveValue(encoded);
  await page.locator('label', { hasText: /^Decode$/ }).click();
  await page.getByRole('textbox', { name: 'Base64 to decode' }).fill(encoded);
  await expect(out).toHaveValue('héllo नमस्ते');
  await page.getByRole('textbox', { name: 'Base64 to decode' }).fill('abc*');
  await expect(page.getByRole('alert')).toContainText('problem at character 4');
});

test('base64: encodes a dropped file and decodes it back to a downloadable image', async ({ page }) => {
  await page.goto('/en/base64/');
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  await page.locator('input[type=file]').first().setInputFiles({ name: 'dot.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByTestId('file')).toContainText('dot.png');
  const out = page.getByRole('textbox', { name: 'Output' });
  await expect(out).toHaveValue(png.toString('base64'));
  await page.locator('label', { hasText: 'As a data: URL' }).click();
  await expect(out).toHaveValue(`data:image/png;base64,${png.toString('base64')}`);

  await page.locator('label', { hasText: /^Decode$/ }).click();
  await page.getByRole('textbox', { name: 'Base64 to decode' }).fill(png.toString('base64'));
  await expect(page.getByTestId('binary')).toContainText('image/png');
  await expect(page.getByRole('img', { name: 'Decoded image' })).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download' }).click();
  expect((await download).suggestedFilename()).toBe('decoded.png');
});
