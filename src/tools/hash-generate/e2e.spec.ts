import type { Page } from '@playwright/test';
import { expect, test } from '../../../e2e/fixtures';

const row = (page: Page, key: string) => page.locator(`[data-testid=copy-list] li[data-key="${key}"] .copy-value`);

test('hash-generate: text hashes, formats and compare', async ({ page }) => {
  await page.goto('/en/hash-generate/');
  await page.getByRole('textbox', { name: 'Text' }).fill('abc');
  await expect(row(page, 'sha256')).toHaveText('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  await expect(row(page, 'md5')).toHaveText('900150983cd24fb0d6963f7d28e17f72');

  await page.getByText('BLAKE3', { exact: true }).click();
  await expect(row(page, 'blake3')).toHaveText('6437b3ac38465133ffb63b75273a8db548c558465d79db03fd359c6cd5bd9d85');

  await page.locator('label', { hasText: 'HEX (uppercase)' }).click();
  await expect(row(page, 'md5')).toHaveText('900150983CD24FB0D6963F7D28E17F72');

  const compare = page.getByRole('textbox', { name: /Compare with/ });
  await compare.fill('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad  abc.txt');
  await expect(page.getByTestId('compare')).toHaveText(/Match: this is the SHA-256/);
  await compare.fill('00'.repeat(32));
  await expect(page.getByTestId('compare')).toContainText('SHA-256');
  await expect(page.getByTestId('compare')).toContainText('No match');

  // The choice of algorithms is remembered.
  await page.reload();
  await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
  await page.getByRole('textbox', { name: 'Text' }).fill('abc');
  await expect(row(page, 'blake3')).toHaveCount(1);
});

test('hash-generate: any file, hashed in chunks', async ({ page }) => {
  await page.goto('/en/hash-generate/');
  // 9 MB of a repeating pattern: three 4 MB chunks.
  const size = 9 * 1024 * 1024;
  const buf = Buffer.alloc(size);
  for (let i = 0; i < size; i++) buf[i] = i % 251;
  const { createHash } = await import('node:crypto');
  const want = createHash('sha256').update(buf).digest('hex');
  await page.locator('input[type=file]').first().setInputFiles({ name: 'data.bin', mimeType: 'application/octet-stream', buffer: buf });
  await expect(page.getByTestId('file')).toContainText('data.bin');
  await expect(row(page, 'sha256')).toHaveText(want, { timeout: 15_000 });

  await page.getByRole('button', { name: 'Hash text instead' }).click();
  await expect(page.getByText('Type some text or drop a file')).toBeVisible();
});

test('hash-generate: Hindi text is hashed as UTF-8', async ({ page }) => {
  await page.goto('/hi/hash-generate/');
  await page.getByRole('textbox', { name: 'टेक्स्ट' }).fill('नमस्ते');
  await expect(row(page, 'md5')).toHaveText('16e2d966d4ab046e2442bc008b4da566');
});
