import { expect, test } from '../../../e2e/fixtures';

test('json-format: formats, minifies and reports errors', async ({ page }) => {
  await page.goto('/en/json-format/');
  const input = page.getByRole('textbox', { name: 'JSON' });
  const output = page.getByRole('textbox', { name: 'Output' });
  await input.fill('{"b":12345678901234567890,"a":[1,2]}');
  await expect(output).toHaveValue('{\n  "b": 12345678901234567890,\n  "a": [\n    1,\n    2\n  ]\n}\n');

  await page.locator('label', { hasText: 'Minify' }).click();
  await page.locator('label', { hasText: 'Sort keys' }).click();
  await expect(output).toHaveValue('{"a":[1,2],"b":12345678901234567890}');

  await input.fill('{\n  "a": 1,\n  "b" 2\n}');
  await expect(page.getByRole('alert')).toContainText('Line 3, column 7');
});

test('json-format: opens a dropped .json file', async ({ page }) => {
  await page.goto('/en/json-format/');
  const dt = await page.evaluateHandle(() => {
    const d = new DataTransfer();
    d.items.add(new File(['[1,2,3]'], 'x.json', { type: 'application/json' }));
    return d;
  });
  await page.dispatchEvent('body', 'drop', { dataTransfer: dt });
  await expect(page.getByRole('textbox', { name: 'JSON' })).toHaveValue('[1,2,3]');
});
