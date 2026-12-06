import type { Page } from '@playwright/test';
import { expect, test } from '../../../e2e/fixtures';

const row = (page: Page, key: string) => page.locator(`[data-testid=copy-list] li[data-key="${key}"] .copy-value`);

test('color-picker: converts any CSS color and keeps it in the link', async ({ page }) => {
  await page.goto('/en/color-picker/');
  const input = page.getByRole('textbox', { name: 'Color', exact: true });
  await input.fill('rebeccapurple');
  await expect(row(page, 'hex')).toHaveText('#663399');
  await expect(row(page, 'rgb')).toHaveText('rgb(102 51 153)');
  await expect(page.getByTestId('name')).toContainText('CSS name: rebeccapurple');
  await expect(page).toHaveURL(/c=rebeccapurple/);

  await input.fill('oklch(70% 0.4 150)');
  await expect(page.getByText('This color is outside sRGB')).toBeVisible();

  await input.fill('nope');
  await expect(page.getByText('That isn’t a color CSS understands.')).toBeVisible();

  await page.goto('/en/color-picker/?c=%23ff0000');
  await expect(row(page, 'hsl')).toHaveText('hsl(0 100% 50%)');
});
