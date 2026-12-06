import { readFile } from 'node:fs/promises';
import { expect, test } from '../../../e2e/fixtures';

test('gitignore: pick, search, combine, custom rules and download', async ({ page }) => {
  await page.goto('/en/gitignore/');
  // The template catalog is a large lazy chunk; under a full parallel run it can take a while.
  await expect(page.getByText('Pick at least one template')).toBeVisible({ timeout: 15_000 });

  await page.getByRole('button', { name: 'Node', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Node', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const search = page.getByRole('textbox', { name: 'Search templates' });
  await search.fill('vscode');
  await expect(page.getByRole('group', { name: 'Templates' }).getByRole('checkbox').first()).toHaveAccessibleName(/VisualStudioCode/);
  await page.getByRole('group', { name: 'Templates' }).getByText('VisualStudioCode').click();
  await search.fill('qqqqzz');
  await expect(page.getByText('Nothing matches')).toBeVisible();

  const out = page.getByRole('textbox', { name: 'Output', exact: true });
  await expect(out).toHaveValue(/^### Node ###\n/);
  await expect(out).toHaveValue(/node_modules\//);
  await expect(out).toHaveValue(/### VisualStudioCode ###/);
  await expect(page.getByText('2 templates combined')).toBeVisible();
  await expect(page.getByText(/version 5e329a2/)).toBeVisible();

  await page.getByRole('textbox', { name: 'Your own rules' }).fill('.env\n/секреты/');
  await expect(out).toHaveValue(/### Custom ###\n\.env\n\/секреты\/\n$/);

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download' }).click();
  const file = await download;
  // Chromium drops the leading dot of a downloaded file name (the page says so and asks to rename it).
  expect(file.suggestedFilename()).toMatch(/^\.?gitignore$/);
  expect(await readFile((await file.path())!, 'utf8')).toContain('### Custom ###');

  await page.getByRole('button', { name: 'Remove Node' }).click();
  await page.getByRole('button', { name: 'Remove VisualStudioCode' }).click();
  await expect(out).toHaveValue(/^### Custom ###/);
  await expect(page.getByText('Your rules only')).toBeVisible();
});
