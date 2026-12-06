import { PDFDocument } from '@cantoo/pdf-lib';
import { expect, test } from '../../../e2e/fixtures';

const lib = (name: string) => new URL(`../../lib/pdf/fixtures/${name}`, import.meta.url).pathname;

async function texts(bytes: Uint8Array): Promise<string[]> {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs');
  const doc = await pdfjs.getDocument({ data: bytes.slice(), verbosity: 0 }).promise;
  const out: string[] = [];
  for (let n = 1; n <= doc.numPages; n++) out.push((await (await doc.getPage(n)).getTextContent()).items.map((i) => ('str' in i ? i.str : '')).join(''));
  return out;
}

test('pdf-organize: move, rotate, delete, insert blank, save', async ({ page }) => {
  await page.goto('/en/pdf-organize/');
  await page.locator('input[type="file"]').setInputFiles(lib('letters.pdf'));
  const cards = page.getByTestId('org-card');
  await expect(cards).toHaveCount(3, { timeout: 20_000 });

  await page.getByRole('button', { name: 'Move Page 3 earlier' }).click();
  await page.getByRole('button', { name: 'Move Page 3 earlier' }).click();
  await expect(cards.first()).toContainText('Page 3');
  await page.getByRole('button', { name: 'Rotate Page 1 right' }).click();
  await expect(cards.nth(1)).toContainText('90°');
  await page.getByRole('button', { name: 'Delete Page 2' }).click();
  await page.getByRole('button', { name: 'Add a blank page after Page 3' }).click();
  await expect(cards).toHaveCount(3);
  await expect(page.getByText('3 pages', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: /Save PDF/ }).click();
  const out = page.locator('.files.outputs .file');
  await expect(out).toContainText('letters-organized.pdf', { timeout: 20_000 });
  const download = page.waitForEvent('download');
  await out.getByRole('button', { name: 'Download' }).click();
  const bytes = new Uint8Array(Buffer.concat(await (await (await download).createReadStream()).toArray()));
  expect(await texts(bytes)).toEqual(['A3', '', 'A1']);
  expect((await PDFDocument.load(bytes)).getPages().map((p) => p.getRotation().angle)).toEqual([0, 0, 90]);
});

test('pdf-organize: reset, and nothing left to save', async ({ page }) => {
  await page.goto('/en/pdf-organize/');
  await page.locator('input[type="file"]').setInputFiles(lib('numbers.pdf'));
  const cards = page.getByTestId('org-card');
  await expect(cards).toHaveCount(2, { timeout: 20_000 });
  await page.getByRole('button', { name: 'Delete Page 1' }).click();
  await page.getByRole('button', { name: 'Delete Page 2' }).click();
  await expect(cards).toHaveCount(0);
  await page.keyboard.press('Control+Enter');
  await expect(page.getByRole('alert').filter({ hasText: 'no pages left' })).toBeVisible();
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(cards).toHaveCount(2);
});

test('pdf-organize: locked files are explained', async ({ page }) => {
  await page.goto('/en/pdf-organize/');
  await page.locator('input[type="file"]').setInputFiles(lib('locked.pdf'));
  await expect(page.getByText('needs a password')).toBeVisible({ timeout: 20_000 });
});
