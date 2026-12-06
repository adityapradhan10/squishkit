import { expect, test } from '../../../e2e/fixtures';

test('csv-json: both directions, nesting, warnings and errors', async ({ page }) => {
  await page.goto('/en/csv-json/');
  const input = page.getByRole('textbox', { name: 'CSV or JSON' });
  const out = page.getByRole('textbox', { name: 'Output' });

  await input.fill('name;zip;city.name\n"Lee; Ana";08001;Madrid\nराम;110001;दिल्ली');
  await expect(out).toHaveValue(JSON.stringify([{ name: 'Lee; Ana', zip: '08001', 'city.name': 'Madrid' }, { name: 'राम', zip: 110001, 'city.name': 'दिल्ली' }], null, 2) + '\n');
  await expect(page.getByText('2 rows · 3 columns · separator: Semicolon ( ; )')).toBeVisible();

  await page.getByText('Rebuild nested objects').click();
  await expect(out).toHaveValue(/"city": \{\n\s+"name": "Madrid"/);

  await input.fill('a,b\n1\n');
  await expect(page.getByText('Row 2 has 1 cell, but the first row has 2.')).toBeVisible();

  await input.fill('[{"n":"王","f":"=1+1","o":{"x":[1,2]}}]');
  await expect(out).toHaveValue(`n,f,o.x.0,o.x.1\n王,"'=1+1",1,2\n`);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: /Download/ }).click();
  expect((await download).suggestedFilename()).toBe('data.csv');

  await page.locator('label', { hasText: 'JSON → CSV' }).click();
  await input.fill('[{"a":1,}]');
  await expect(page.getByRole('alert')).toContainText('Line 1');
});
