import { expect, test } from '../../../e2e/fixtures';

test('json-to-types: languages, root name, list input and errors', async ({ page }) => {
  await page.goto('/en/json-to-types/');
  const input = page.getByRole('textbox', { name: 'JSON' });
  const out = page.getByRole('textbox', { name: 'Output' });
  await input.fill('{"id": 1, "user-name": "王", "tags": ["a"], "address": {"city": "Pune"}}');
  await expect(out).toHaveValue('export interface Address {\n  city: string;\n}\n\nexport interface Root {\n  id: number;\n  "user-name": string;\n  tags: string[];\n  address: Address;\n}\n');
  await expect(page.getByText('2 types')).toBeVisible();

  await page.locator('label', { hasText: 'Go' }).click();
  await page.getByRole('textbox', { name: 'Root type name' }).fill('person');
  await expect(out).toHaveValue(/type Person struct \{\n\tID +int64 +`json:"id"`/);
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: /Download/ }).click();
  expect((await download).suggestedFilename()).toBe('types.go');

  await page.locator('label', { hasText: 'Python' }).click();
  await input.fill('[{"a": 1}, {"a": 2, "b": null}]');
  await expect(out).toHaveValue('from typing import Any, NotRequired, TypedDict\n\n\nclass Person(TypedDict):\n    a: int\n    b: NotRequired[Any]\n\n\nPersonList = list[Person]\n');
  await expect(page.getByText('The top level is a list')).toBeVisible();

  await input.fill('{"a": }');
  await expect(page.getByRole('alert')).toContainText('Line 1');
});
