import { expect, test } from '../../../e2e/fixtures';

test('json-yaml: both directions, detection and errors', async ({ page }) => {
  await page.goto('/en/json-yaml/');
  const input = page.getByRole('textbox', { name: 'JSON or YAML' });
  const out = page.getByRole('textbox', { name: 'Output' });
  await input.fill('{"name":"Ada","tags":["true","x"],"n":1.0}');
  await expect(out).toHaveValue('name: Ada\ntags:\n  - "true"\n  - x\nn: 1.0\n');
  await expect(page.getByText('Valid JSON → YAML')).toBeVisible();

  await input.fill('country: no\nports:\n  - 80\n');
  await expect(out).toHaveValue('{\n  "country": "no",\n  "ports": [\n    80\n  ]\n}\n');

  await input.fill('a:\n  b: 1\n c: 2\n');
  await expect(page.getByRole('alert')).toContainText('Line 3');

  await page.locator('label', { hasText: 'JSON → YAML' }).click();
  await input.fill('{"a": 1,}');
  await expect(page.getByRole('alert')).toContainText('isn’t valid JSON');
});
