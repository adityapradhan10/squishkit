import { expect, test } from '../../../e2e/fixtures';

test('url-parse: parts, punycode, editing and trackers', async ({ page }) => {
  await page.goto('/en/url-parse/');
  const input = page.getByRole('textbox', { name: 'URL', exact: true });
  await input.fill('https://xn--fsqu00a.xn--0zwm56d:8080/%E8%B7%AF?q=a+b&utm_source=x&fbclid=1#top');
  const parts = page.locator('.url-parts');
  await expect(parts).toContainText('例子.测试');
  await expect(parts).toContainText('xn--fsqu00a.xn--0zwm56d');
  await expect(parts).toContainText('8080');
  await expect(parts).toContainText('/路');
  await expect(page.getByText('3 query parameters')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Value 1' })).toHaveValue('a b');

  await page.getByRole('textbox', { name: 'Value 1' }).fill('ab & c');
  await expect(input).toHaveValue('https://xn--fsqu00a.xn--0zwm56d:8080/%E8%B7%AF?q=ab+%26+c&utm_source=x&fbclid=1#top');
  await page.getByRole('button', { name: 'Remove trackers (2)' }).click();
  await expect(input).toHaveValue('https://xn--fsqu00a.xn--0zwm56d:8080/%E8%B7%AF?q=ab+%26+c#top');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await page.getByRole('textbox', { name: 'Name 2' }).fill('lang');
  await page.getByRole('textbox', { name: 'Value 2' }).fill('हिन्दी');
  await expect(input).toHaveValue(/&lang=%E0%A4%B9.*#top$/);
  await page.getByRole('button', { name: 'Remove parameter 1' }).click();
  await expect(input).toHaveValue(/\?lang=%E0%A4%B9[^&]*#top$/);

  await input.fill('example.com/a');
  await expect(page.getByText('https:// is assumed')).toBeVisible();
  await input.fill('https://exa[mple.com');
  await expect(page.getByRole('alert')).toContainText('isn’t a URL');
});
