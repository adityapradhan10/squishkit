import { expect, test } from '../../../e2e/fixtures';

test('word-count: counts live, in any script', async ({ page }) => {
  await page.goto('/en/word-count/');
  const input = page.getByRole('textbox', { name: 'Text' });
  await input.fill('Hello, world! This is SquishKit.\n\nSecond paragraph here.');
  const stats = page.getByTestId('stats');
  await expect(stats.locator('.stat', { hasText: /^Words/ })).toContainText('8');
  await expect(stats.locator('.stat', { hasText: /^Paragraphs/ })).toContainText('2');
  await input.fill('我喜欢编程。今天天气很好。');
  await expect(stats.locator('.stat', { hasText: /^Sentences/ })).toContainText('2');
});
