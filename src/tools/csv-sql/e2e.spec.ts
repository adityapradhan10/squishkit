import { expect, test } from '../../../e2e/fixtures';

test('csv-sql: types, dialects, batches and download', async ({ page }) => {
  await page.goto('/en/csv-sql/');
  const input = page.getByRole('textbox', { name: 'CSV' });
  const out = page.getByRole('textbox', { name: 'Output' });
  await input.fill("id;name;zip\n1;O'Brien;08001\n2;王芳;\n");
  await expect(out).toHaveValue(`CREATE TABLE "my_table" (\n  "id" INTEGER,\n  "name" TEXT,\n  "zip" TEXT\n);\n\nINSERT INTO "my_table" ("id", "name", "zip") VALUES\n  (1, 'O''Brien', '08001'),\n  (2, '王芳', NULL);\n`);
  await expect(page.getByText('2 rows · 3 columns · separator: Semicolon ( ; )')).toBeVisible();

  await page.getByLabel('Database').selectOption('sqlserver');
  await page.getByLabel('Rows per INSERT').selectOption('1');
  await page.getByRole('textbox', { name: 'Table name' }).fill('dbo.people');
  await page.getByText('Include CREATE TABLE').click();
  await expect(out).toHaveValue(`INSERT INTO [dbo].[people] ([id], [name], [zip]) VALUES (1, N'O''Brien', N'08001');\nINSERT INTO [dbo].[people] ([id], [name], [zip]) VALUES (2, N'王芳', NULL);\n`);

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: /Download/ }).click();
  expect((await download).suggestedFilename()).toBe('dbo.people.sql');

  await input.fill('a,b\n1\n');
  await expect(page.getByText('Row 2 has 1 cell, but the first row has 2.')).toBeVisible();
});
