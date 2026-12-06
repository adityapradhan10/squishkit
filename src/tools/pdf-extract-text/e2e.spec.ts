import { expect, runTool, test } from '../../../e2e/fixtures';

const fixture = (name: string) => new URL(`./fixtures/${name}`, import.meta.url).pathname;
const lib = (name: string) => new URL(`../../lib/pdf/fixtures/${name}`, import.meta.url).pathname;

test('pdf-extract-text: multilingual text, page markers and paragraphs', async ({ page }) => {
  await page.goto('/en/pdf-extract-text/');
  await page.locator('input[type="file"]').setInputFiles(fixture('multilingual.pdf'));
  await runTool(page);
  const out = page.getByRole('textbox', { name: 'Text' });
  await expect(out).toHaveValue(/--- Page 1 ---/, { timeout: 20_000 });
  const text = await out.inputValue();
  expect(text).toContain('Quarterly report');
  expect(text).toContain('The committee reviewed the budget and\napproved');
  // Chromium maps the glyph of "ि" to nothing in this file, so that one letter can't come back.
  expect(text).toContain('नमस्ते दुनया, यह एक परीक्षण है।');
  expect(text).toContain('مرحبا بالعالم');
  expect(text).toContain('你好，世界。这是第二页。');
  expect(text).toContain('--- Page 2 ---');

  await page.getByText('Join wrapped lines into paragraphs', { exact: true }).click();
  await runTool(page);
  await expect(out).toHaveValue(/The committee reviewed the budget and approved the proposal/, { timeout: 20_000 });

  const download = page.waitForEvent('download');
  await page.locator('.files .file').filter({ hasText: 'multilingual' }).getByRole('button', { name: 'Download' }).click();
  expect((await download).suggestedFilename()).toBe('multilingual.txt');
});

test('pdf-extract-text: scanned and locked files are explained', async ({ page }) => {
  await page.goto('/en/pdf-extract-text/');
  await page.locator('input[type="file"]').setInputFiles([fixture('scanned.pdf'), lib('locked.pdf')]);
  await runTool(page);
  await expect(page.getByRole('alert').filter({ hasText: 'OCR' })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('alert').filter({ hasText: 'password' })).toBeVisible();
});
