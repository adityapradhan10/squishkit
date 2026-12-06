import { expect, test } from '../../../e2e/fixtures';

test('find-replace: plain and regex rules, in order', async ({ page }) => {
  await page.goto('/en/find-replace/');
  await page.getByRole('textbox', { name: 'Text' }).fill('cat Cat category\nname=Ada');
  await page.getByRole('textbox', { name: 'Find' }).fill('cat');
  await page.getByRole('textbox', { name: 'Replace with' }).fill('dog');
  const out = page.getByRole('textbox', { name: 'Output' });
  await expect(out).toHaveValue('dog dog dogegory\nname=Ada');
  await page.locator('label', { hasText: 'Whole words' }).click();
  await expect(out).toHaveValue('dog dog category\nname=Ada');
  await expect(page.getByTestId('counts')).toHaveText('2 replacements');

  await page.getByRole('button', { name: 'Add a rule' }).click();
  await page.getByRole('textbox', { name: 'Rule 2' }).fill('^(\\w+)=(\\w+)$');
  await page.getByRole('textbox', { name: 'Replace with' }).nth(1).fill('$2 is $1');
  await page.locator('.rule').nth(1).locator('label', { hasText: 'Regular expression' }).click();
  await expect(out).toHaveValue('dog dog category\nAda is name');
});

test('find-replace: stops a runaway pattern instead of freezing', async ({ page, browserName }) => {
  await page.goto('/en/find-replace/');
  await page.getByRole('textbox', { name: 'Text' }).fill(`${'a'.repeat(40)}!`);
  await page.locator('label', { hasText: 'Regular expression' }).click();
  await page.getByRole('textbox', { name: 'Find' }).fill('^(a+)+$');
  // Safari's regex engine abandons runaway backtracking by itself (after about half a second) and
  // reports no match, so our 3-second stop never fires there. Either way the page must not freeze.
  if (browserName === 'webkit') await expect(page.getByText('No matches')).toBeVisible({ timeout: 8000 });
  else await expect(page.getByRole('alert')).toContainText('took longer than 3 seconds', { timeout: 8000 });
  // The page still responds.
  await page.getByRole('textbox', { name: 'Find' }).fill('a');
  await expect(page.getByRole('textbox', { name: 'Output' })).toBeVisible();
});
