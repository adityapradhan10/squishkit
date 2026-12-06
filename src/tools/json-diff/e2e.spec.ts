import { expect, test } from '../../../e2e/fixtures';

test('json-diff: changes, match by key, patch and errors', async ({ page }) => {
  await page.goto('/en/json-diff/');
  const a = page.getByRole('textbox', { name: 'Original JSON' });
  const b = page.getByRole('textbox', { name: 'Changed JSON' });
  await a.fill('{"v": 1.0, "name": "राम", "list": [{"id": 1}, {"id": 2, "x": "a"}]}');
  await b.fill('{"name": "王", "v": 1, "list": [{"id": 2, "x": "b"}, {"id": 1}], "new": true}');
  const changes = page.getByTestId('changes');
  await expect(changes).toContainText('$.name');
  await expect(changes).toContainText(/"राम" →.*"王"/);
  await expect(changes).toContainText('$.new');
  await expect(changes).not.toContainText('$.v');

  await page.getByRole('textbox', { name: 'Match list items by field' }).fill('id');
  await expect(changes).toContainText('$.list[id=2].x');
  await expect(page.getByText('can’t be written as a JSON Patch')).toBeVisible();
  await page.getByRole('textbox', { name: 'Match list items by field' }).fill('');

  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'JSON Patch' }).click();
  expect((await download).suggestedFilename()).toBe('changes.patch.json');

  await b.fill('{"name": "राम", "list": [{"id": 1}, {"x": "a", "id": 2}], "v": 1}');
  await expect(page.getByText('No differences')).toBeVisible();

  await b.fill('{"a": ]');
  await expect(page.getByRole('alert')).toContainText('Changed JSON: Line 1');
});
