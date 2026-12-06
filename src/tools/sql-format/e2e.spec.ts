import { expect, test } from '../../../e2e/fixtures';

test('sql-format: formats in a worker, dialects and errors', async ({ page }) => {
  await page.goto('/en/sql-format/');
  const input = page.getByRole('textbox', { name: 'SQL', exact: true });
  const out = page.getByRole('textbox', { name: 'Output' });
  await input.fill("select a,b from t where x=1 and name='नमस्ते'");
  await expect(out).toHaveValue("SELECT\n  a,\n  b\nFROM\n  t\nWHERE\n  x = 1\n  AND name = 'नमस्ते'\n");

  await page.locator('label', { hasText: 'lowercase' }).click();
  await expect(out).toHaveValue(/^select\n {2}a,/);

  await page.getByRole('combobox', { name: 'Dialect' }).selectOption('postgresql');
  await input.fill('SELECT 1;\nSELECT "abc FROM t');
  await expect(page.getByRole('alert')).toContainText('Line 2, column 8');
  await expect(page.getByRole('alert')).toContainText('PostgreSQL');
});
