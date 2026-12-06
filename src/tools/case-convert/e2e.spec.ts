import { expect, test } from '../../../e2e/fixtures';

test('case-convert: converts live and switches style', async ({ page }) => {
  await page.goto('/en/case-convert/');
  await page.getByRole('textbox', { name: 'Text' }).fill('hello wonderful world\nuserAccountId');
  const out = page.getByRole('textbox', { name: 'Output' });
  await expect(out).toHaveValue('Hello Wonderful World\nUserAccountId');
  await page.locator('label', { hasText: 'snake_case' }).click();
  await expect(out).toHaveValue('hello_wonderful_world\nuser_account_id');
  await page.locator('label', { hasText: 'UPPER CASE' }).click();
  await expect(out).toHaveValue('HELLO WONDERFUL WORLD\nUSERACCOUNTID');
});

test('case-convert: Arabic page, mixed scripts', async ({ page }) => {
  await page.goto('/ar/case-convert/');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.getByRole('textbox', { name: 'النص' }).fill('مرحبا hello');
  await expect(page.getByRole('textbox', { name: 'الإخراج' })).toHaveValue('مرحبا Hello');
});
