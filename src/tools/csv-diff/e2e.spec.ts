import { expect, test } from '../../../e2e/fixtures';

test('csv-diff compares two local CSV files by key', async ({ page }) => {
  const sent: string[] = [];
  page.context().on('request', (request) => sent.push(request.url()));
  await page.goto('/en/csv-diff/');
  const pickers = page.locator('input[type=file][accept*=".csv"]');
  await pickers.nth(0).setInputFiles({
    name: 'original.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('id,customer,quantity\n001,CsvPrivateSentinel,2\n002,Ana,3\n003,ليلى,1'),
  });
  await pickers.nth(1).setInputFiles({
    name: 'updated.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from('quantity,customer,id\n1,ليلى,003\n4,CsvPrivateSentinel,001\n2,Sam,004'),
  });
  await page.getByLabel('Match rows by').selectOption('id');
  const result = page.locator('.csv-diff');
  await expect(result.getByRole('status')).toHaveText('Rows added: 1 · Rows removed: 1 · Rows changed: 1 · Rows unchanged: 1');
  await expect(result.getByText('004', { exact: true })).toBeVisible();
  await expect(result.getByText('002', { exact: true })).toBeVisible();
  await expect(result.getByText('001', { exact: true })).toBeVisible();
  await expect(result.getByText('Before: 2', { exact: true })).toBeVisible();
  await expect(result.getByText('After: 4', { exact: true })).toBeVisible();
  expect(sent.some((url) => decodeURI(url).includes('CsvPrivateSentinel'))).toBe(false);

  await page.getByRole('textbox', { name: 'Updated CSV' }).fill('id,customer,quantity\n001,Ana,4\n001,Sam,2');
  await expect(result.getByRole('alert')).toContainText('Updated CSV repeats a key in data record 2');
  await expect(result.getByRole('status')).toHaveCount(0);
  await page.getByRole('textbox', { name: 'Updated CSV' }).fill('id,customer,quantity\n,Ana,4');
  await expect(result.getByRole('alert')).toContainText('Updated CSV has a blank key in data record 1');
});

test('csv-diff supports keyboard selection and RTL at 360 px in dark mode @mobile', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/ar/csv-diff/');
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.getByRole('textbox', { name: 'CSV الأصلي' }).fill('معرّف,كمية\n001,2');
  await page.getByRole('textbox', { name: 'CSV المحدّث' }).fill('كمية,معرّف\n4,001');
  const key = page.getByLabel('مطابقة الصفوف حسب');
  await key.focus();
  await key.press('Home');
  await key.press('ArrowDown');
  await key.press('Tab');
  await expect(key).toHaveValue('معرّف');
  await expect(page.locator('.csv-diff').getByText('001', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test('csv-diff stops its worker even during the input supersession grace period', async ({ page }) => {
  await page.addInitScript(() => {
    const WebWorker = window.Worker;
    // Freeze the elapsed time checked by useWorkerTask and hold the first compare request.
    // A Cancel action must terminate that worker even with zero elapsed time.
    Object.defineProperty(performance, 'now', { value: () => 0 });
    let holdComparison = true;
    window.Worker = class extends WebWorker {
      held = false;

      override postMessage(message: { method?: string }) {
        if (holdComparison && message.method === 'compare') {
          this.held = true;
          document.documentElement.dataset['compareRunning'] = 'true';
          return;
        }
        super.postMessage(message);
      }

      override terminate() {
        if (this.held) {
          holdComparison = false;
          document.documentElement.dataset['compareRunning'] = 'false';
        }
        super.terminate();
      }
    };
  });
  await page.goto('/en/csv-diff/');
  await page.getByRole('textbox', { name: 'Original CSV' }).fill('id\n001');
  await page.getByRole('textbox', { name: 'Updated CSV' }).fill('id\n002');
  await expect(page.locator('html')).toHaveAttribute('data-compare-running', 'true');
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-compare-running', 'false');
  await expect(page.locator('.csv-diff').getByRole('status')).toHaveText('Comparison cancelled.');
  await page.getByRole('button', { name: 'Resume comparison' }).click();
  await page.getByLabel('Match rows by').selectOption('id');
  await expect(page.locator('.csv-diff').getByRole('status')).toHaveText(
    'Rows added: 1 · Rows removed: 1 · Rows changed: 0 · Rows unchanged: 0',
  );
});
