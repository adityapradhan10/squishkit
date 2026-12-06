import { expect, test } from '../../../e2e/fixtures';

test('regex-test: matches, groups, flags, replace and runaway patterns', async ({ page, browserName }) => {
  await page.goto('/en/regex-test/');
  const text = page.getByRole('textbox', { name: 'Test text' });
  const pattern = page.getByRole('textbox', { name: 'Pattern' });
  await text.fill('Order #1042 and #1043\nरिफ़ंड #1044');
  await expect(page.getByTestId('count')).toHaveText('3 matches');
  await expect(page.getByTestId('highlight').locator('mark')).toHaveText(['#1042', '#1043', '#1044']);
  await expect(page.getByTestId('matches').locator('tbody tr').first()).toContainText('1042');

  await pattern.fill('(?<word>order)');
  await expect(page.getByTestId('count')).toHaveText('No matches');
  await page.getByText('ignore case').click();
  await expect(page.getByTestId('count')).toHaveText('1 match');
  await expect(page.getByTestId('matches')).toContainText('Group 1 · word');

  await page.getByText('Also try a replace').click();
  await page.getByRole('textbox', { name: 'Replace with' }).fill('[$<word>]');
  await expect(page.getByRole('textbox', { name: 'After replace' })).toHaveValue('[Order] #1042 and #1043\nरिफ़ंड #1044');

  await pattern.fill('(');
  await expect(page.getByRole('alert')).toContainText('This pattern isn’t valid');

  await pattern.fill('^(a+)+$');
  await text.fill('a'.repeat(40) + '!');
  // Safari's regex engine abandons runaway backtracking by itself (after about half a second) and
  // reports no match, so our 3-second stop never fires there. Either way the page must not freeze.
  if (browserName === 'webkit') await expect(page.getByText('No matches')).toBeVisible({ timeout: 8000 });
  else await expect(page.getByRole('alert')).toContainText('longer than 3 seconds', { timeout: 8000 });
});
