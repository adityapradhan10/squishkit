import { expect, test } from '../../../e2e/fixtures';

test('unit-convert: converts, swaps, switches measure and keeps it in the link', async ({ page }) => {
  await page.goto('/en/unit-convert/');
  const primary = page.locator('.kv-table tr.is-primary td');
  await expect(primary).toHaveText('0.621371192237 mi');

  await page.getByRole('button', { name: 'Swap units' }).click();
  await expect(primary).toHaveText('1.609344 km');
  await expect(page).toHaveURL(/from=mile/);

  await page.getByLabel('Measure').selectOption('temperature');
  await page.getByRole('textbox', { name: 'Value' }).fill('100');
  await page.getByRole('textbox', { name: 'Value' }).press('Tab');
  await expect(primary).toHaveText('212 °F');
  await expect(page.getByTestId('copy-list').locator('li[data-key="kelvin"]')).toContainText('373.15 K');

  await page.getByRole('textbox', { name: 'Value' }).fill('-300');
  await page.getByRole('textbox', { name: 'Value' }).press('Tab');
  await expect(page.getByRole('alert')).toContainText('absolute zero');

  // A link to a measure alone opens with that measure's usual pair.
  await page.goto('/en/unit-convert/?kind=data&value=1');
  await expect(primary).toHaveText('0.931322574615 GiB');
});

test('unit-convert: localized numbers and names', async ({ page }) => {
  await page.goto('/es/unit-convert/?kind=mass&value=2.5&from=kilogram&to=pound');
  await expect(page.locator('.kv-table tr.is-primary td')).toHaveText('5,51155655462 lb');
  await expect(page.getByRole('textbox', { name: 'Valor' })).toHaveValue('2,5');
});
