import { readFileSync } from 'node:fs';
import { expect, test } from '../../../e2e/fixtures';

const fixture = (name: string) => new URL(`./fixtures/${name}`, import.meta.url).pathname;

test('image-metadata-view: camera, owner, location and a JSON export from JPEG, PNG and WebP', async ({ page }) => {
  await page.goto('/en/image-metadata-view/');
  await page.locator('input[type="file"]').setInputFiles([fixture('photo.jpg'), fixture('drawing.png'), fixture('camera.webp'), fixture('gradient.png')]);
  for (const name of ['photo.jpg', 'drawing.png', 'camera.webp'])
    await expect(page.locator('.file', { hasText: name }).locator('.fmeta')).toContainText('fields', { timeout: 30_000 });

  for (const name of ['photo.jpg', 'camera.webp']) {
    await page.getByRole('button', { name, exact: true }).click();
    const report = page.locator('.meta-report');
    await expect(report.getByText('Anyone you share this file with can see:')).toBeVisible();
    await expect(report.getByText('where it was taken (GPS coordinates)')).toBeVisible();
    await expect(report.locator('.meta-loc .mono')).toHaveText('48.858200, 2.294500');
    await expect(report.locator('.meta-loc')).toContainText('48° 51′ 29.52″ N, 2° 17′ 40.2″ E');
    await expect(report.getByRole('row', { name: /Camera/ })).toContainText('Canon EOS R5');
    await expect(report.getByRole('row', { name: /Serial number/ })).toContainText('012345678901');
    await expect(report.getByRole('row', { name: /Owner or author/ })).toContainText('Jane Example');
    await expect(report.getByRole('row', { name: /Taken/ })).toContainText('2024');
    await expect(report.getByRole('link', { name: 'Remove photo metadata' })).toHaveAttribute('href', '/en/image-strip-metadata/');
  }

  // Every group opens as a table of raw tags.
  await page.locator('summary', { hasText: 'GPS' }).click();
  await expect(page.locator('.meta-group[open]').getByRole('row', { name: /GPSLatitudeRef/ })).toContainText('N');

  const row = page.locator('.file', { hasText: 'photo.jpg' });
  const download = page.waitForEvent('download');
  await row.getByRole('button', { name: 'Download' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('photo-metadata.json');
  const json = JSON.parse(readFileSync((await file.path())!, 'utf8'));
  expect(json.ifd0.Model).toBe('Canon EOS R5');
  expect(json.gps.latitude).toBeCloseTo(48.8582, 4);

  await page.getByRole('button', { name: 'gradient.png', exact: true }).click();
  await expect(page.getByText('Nothing personal found')).toBeVisible();
});

test('image-metadata-view: corrupt file and the Arabic page', async ({ page }) => {
  await page.goto('/ar/image-metadata-view/');
  await page.locator('input[type="file"]').setInputFiles(fixture('corrupt.jpg'));
  const row = page.locator('.file', { hasText: 'corrupt.jpg' });
  await expect(row.locator('.fst')).toContainText('تم', { timeout: 30_000 });
  await expect(row.locator('.fmeta')).toContainText('لم يُعثر على بيانات وصفية');
});
