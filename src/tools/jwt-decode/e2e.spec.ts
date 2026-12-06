import { expect, test } from '../../../e2e/fixtures';

const EXAMPLE =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';

test('jwt-decode: decodes a token and warns that the signature is not verified', async ({ page }) => {
  await page.goto('/en/jwt-decode/');
  await page.getByRole('textbox', { name: 'Token' }).fill(EXAMPLE);
  await expect(page.getByText('The signature is not checked')).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Payload' })).toHaveValue(/"name": "John Doe"/);
  await expect(page.getByRole('row', { name: /Issued at/ })).toContainText('2018');
  await page.getByRole('textbox', { name: 'Token' }).fill('nope');
  await expect(page.getByRole('alert')).toContainText('three parts');
});

test('jwt-decode: pasted token on the home page offers this tool', async ({ page, browserName }) => {
  test.skip(browserName === 'firefox', 'Firefox drops the data of a paste event made by a script');
  await page.goto('/en/');
  await page.evaluate((jwt) => {
    const dt = new DataTransfer();
    dt.setData('text/plain', jwt);
    document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true }));
  }, EXAMPLE);
  await page.getByRole('button', { name: /JWT decoder/ }).click();
  await expect(page).toHaveURL(/\/en\/jwt-decode\/$/);
  await expect(page.getByRole('textbox', { name: 'Token' })).toHaveValue(EXAMPLE);
});
