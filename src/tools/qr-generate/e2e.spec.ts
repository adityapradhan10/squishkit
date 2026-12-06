import { expect, test } from '../../../e2e/fixtures';

test('qr-generate: text, Wi-Fi, warnings, logo and downloads', async ({ page }) => {
  await page.goto('/en/qr-generate/');
  const qr = page.getByTestId('qr');
  await expect(qr).toHaveAttribute('data-payload', 'https://example.com');
  await expect(page.getByTestId('qr-info')).toContainText('Version 2');

  await page.getByRole('textbox', { name: 'Link or text' }).fill('');
  await expect(page.getByText('Fill in the fields above')).toBeVisible();
  await page.getByRole('textbox', { name: 'Link or text' }).fill('नमस्ते 你好');
  await expect(qr).toBeVisible();

  await page.locator('label', { hasText: 'Wi-Fi' }).click();
  await page.getByRole('textbox', { name: 'Network name (SSID)' }).fill('Home;Net');
  await page.getByRole('textbox', { name: 'Password' }).fill('secret');
  await expect(qr).toHaveAttribute('data-payload', 'WIFI:T:WPA;S:Home\\;Net;P:secret;;');

  // Light code on a dark background is flagged.
  await page.getByRole('textbox', { name: 'Foreground', exact: true }).fill('#eeeeee');
  await page.getByRole('textbox', { name: 'Background', exact: true }).fill('#111111');
  await expect(page.getByText('lighter than its background')).toBeVisible();

  const svg = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download SVG' }).click();
  expect((await svg).suggestedFilename()).toBe('qr-code.svg');

  // A logo forces level H.
  await page.locator('input[type=file]').setInputFiles({
    name: 'logo.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5" fill="red"/></svg>'),
  });
  await expect(qr.locator('image')).toHaveCount(1);
  await expect(page.getByRole('radio', { name: 'High (30%)' })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Low (7%)' })).toBeDisabled();

  const png = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download PNG' }).click();
  expect((await png).suggestedFilename()).toBe('qr-code.png');
});

test('qr-generate: too long for a code', async ({ page }) => {
  await page.goto('/en/qr-generate/');
  await page.getByRole('textbox', { name: 'Link or text' }).fill('x'.repeat(2400));
  await expect(page.getByRole('alert')).toContainText('2,400 bytes');
});
