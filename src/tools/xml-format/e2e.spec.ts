import { expect, test } from '../../../e2e/fixtures';

// Firefox also logs the DOMParser diagnostic for the intentionally mismatched tag.
test.use({ allowErrors: [/XML Parsing Error: mismatched tag\. Expected: <\/p>/] });

test('xml-format: validates input and preserves inline content @mobile', async ({ page }) => {
  await page.goto('/en/xml-format/');
  const input = page.getByRole('textbox', { name: 'XML', exact: true });
  const output = page.getByRole('textbox', { name: 'Output' });
  await input.fill('<doc><p>Hi <b>τέστ</b>!</p><br/></doc>');
  await expect(output).toHaveValue('<doc>\n  <p>Hi <b>τέστ</b>!</p>\n  <br/>\n</doc>');
  await input.fill('<doc><p></doc>');
  await expect(page.getByRole('alert')).toContainText('Malformed XML');
  await expect(output).toHaveCount(0);
  await input.fill('<!DOCTYPE a><a/>');
  await expect(page.getByRole('alert')).toContainText('DOCTYPE');
  await input.fill('');
  await expect(page.getByRole('alert')).toHaveCount(0);
});

test('xml-format: keyboard input at 360px in Arabic @mobile', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 720 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/ar/xml-format/');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  const input = page.getByRole('textbox', { name: 'XML', exact: true });
  await input.focus();
  await page.keyboard.insertText('<a><b>مرحبا</b></a>');
  await expect(page.locator('textarea[readonly]')).toHaveValue('<a>\n  <b>مرحبا</b>\n</a>');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});
