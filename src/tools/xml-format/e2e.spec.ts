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

test('xml-format: permits literal markup and user-defined parsererror elements', async ({ page }) => {
  await page.goto('/en/xml-format/');
  const input = page.getByRole('textbox', { name: 'XML', exact: true });
  const output = page.getByRole('textbox', { name: 'Output' });
  const xml = '<a><![CDATA[<!DOCTYPE html>]]></a>';
  await input.fill(xml);
  await expect(output).toHaveValue(xml);
  const child = '<parsererror xmlns="http://www.w3.org/1999/xhtml">note</parsererror>';
  await input.fill('<root>' + child + '</root>');
  await expect(output).toHaveValue('<root>\n  ' + child + '\n</root>');
  await input.fill('<?xml version="1.0" encoding="UTF-16"?><a/>');
  await expect(output).toHaveValue('<?xml version="1.0" encoding="UTF-8"?>\n<a/>');
});

test('xml-format: decodes Latin-1 files and produces UTF-8 XML', async ({ page }) => {
  await page.goto('/en/xml-format/');
  const file = page.waitForEvent('filechooser');
  await page.getByText('Choose a file', { exact: true }).click();
  const xml = '<?xml version="1.0" encoding="ISO-8859-1"?><a>café</a>';
  await (await file).setFiles({ name: 'test.xml', mimeType: 'application/xml', buffer: Buffer.from(xml, 'latin1') });
  await expect(page.locator('textarea[readonly]')).toHaveValue('<?xml version="1.0" encoding="UTF-8"?>\n<a>café</a>');
});

test.describe('namespace validation', () => {
  test.use({ allowErrors: [/XML Parsing Error: duplicate attribute/] });
  test('xml-format: rejects duplicate expanded names even when the namespace contains parsererror', async ({ page }) => {
    await page.goto('/en/xml-format/');
    await page
      .getByRole('textbox', { name: 'XML', exact: true })
      .fill('<r xmlns:a="urn:parsererror" xmlns:b="urn:parsererro&#114;" a:x="1" b:x="2"/>');
    await expect(page.getByRole('alert')).toContainText('Malformed XML');
    await expect(page.locator('textarea[readonly]')).toHaveCount(0);
  });
});

test.describe('namespace prefixes', () => {
  test.use({ allowErrors: [/XML Parsing Error: prefix not bound to a namespace/] });
  test('xml-format: rejects undeclared parsererror prefixes', async ({ page }) => {
    await page.goto('/en/xml-format/');
    const input = page.getByRole('textbox', { name: 'XML', exact: true });
    await input.fill('<r xmlns:parsererror_="urn:x"><parsererror:a/></r>');
    await expect(page.getByRole('alert')).toContainText('Malformed XML');
    await expect(page.locator('textarea[readonly]')).toHaveCount(0);
  });
});
