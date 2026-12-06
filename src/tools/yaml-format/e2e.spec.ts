import { expect, test } from '../../../e2e/fixtures';

test('yaml-format: format, options, warnings and errors', async ({ page }) => {
  await page.goto('/en/yaml-format/');
  const input = page.getByRole('textbox', { name: 'YAML' });
  const out = page.getByRole('textbox', { name: 'Output' });
  await input.fill('# स्वागत\nz:    1   # last\na:\n    list: [1, 2]\n    name: "王"\ncountry: no\n');
  await expect(out).toHaveValue('# स्वागत\nz: 1 # last\na:\n  list: [1, 2]\n  name: "王"\ncountry: no\n');
  await expect(page.getByText('Line 6: no is text in YAML 1.2')).toBeVisible();

  await page.getByText('Sort keys A–Z').click();
  await page.getByText('Write inline lists and maps').click();
  await page.getByText('Remove quotes that aren’t needed').click();
  await page.locator('label', { hasText: '4 spaces' }).click();
  await expect(out).toHaveValue('# स्वागत\na:\n    list:\n        - 1\n        - 2\n    name: 王\ncountry: no\nz: 1 # last\n');

  await input.fill('a: 1\nb: 2\n');
  await expect(page.getByText('Valid YAML · already formatted')).toBeVisible();

  await input.fill('a: 1\na: 2\n');
  await expect(page.getByRole('alert')).toContainText('Line 2');
  await expect(page.getByRole('alert')).toContainText('appears twice');
});
