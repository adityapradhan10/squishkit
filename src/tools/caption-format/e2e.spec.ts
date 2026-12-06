import { expect, test } from '../../../e2e/fixtures';

test('caption-format: formats hashtags and checks limits', async ({ page }) => {
  await page.goto('/en/caption-format/');
  await page.getByRole('textbox', { name: 'Caption' }).fill('Hello #a world #a #b');
  const out = page.getByRole('textbox', { name: 'Output' });
  await expect(out).toHaveValue('Hello #a world #b');
  await page.locator('label', { hasText: 'Move hashtags to the end' }).click();
  await expect(out).toHaveValue('Hello world\n\n#a #b');
  await expect(page.locator('[data-platform="x"]')).toContainText('18 / 280');
  await page.getByRole('textbox', { name: 'Caption' }).fill('你'.repeat(150));
  await expect(page.locator('[data-platform="x"]')).toContainText('300 / 280');
  await expect(page.locator('[data-platform="x"]')).toContainText('20 over');
  await expect(page.locator('[data-platform="bluesky"]')).toContainText('Fits');
});
