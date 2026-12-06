import { expect, runTool, test } from './fixtures';

const png = new URL('../src/tools/image-compress/fixtures/gradient.png', import.meta.url).pathname;

test('landing page: no tool list, and its doors lead to the dashboard', async ({ page }) => {
  await page.goto('/en/');
  await expect(page.locator('[data-side]')).toHaveCount(0);
  await page.locator('.inside-card[href$="#pdf"]').click();
  await expect(page).toHaveURL(/\/en\/tools\/#pdf$/);
  await expect(page.locator('details#pdf')).toHaveJSProperty('open', true);
});

test('sidebar: Ctrl+K from the landing page searches every tool and Enter opens the best match', async ({ page }) => {
  await page.goto('/en/');
  const side = page.locator('[data-side]');
  await page.keyboard.press('Control+k');
  const input = page.locator('#side-q');
  await expect(page).toHaveURL(/\/en\/tools\/$/);
  await expect(input).toBeFocused();
  await input.fill('jwt');
  await expect(side.locator('.side-link:visible').first()).toContainText('JWT');
  await expect(side.locator('.side-link', { hasText: 'Compress images' })).toBeHidden();
  await input.fill('zzzzqqqq');
  await expect(side.locator('[data-empty]')).toBeVisible();
  await input.fill('jwt');
  await expect(side.locator('[data-empty]')).toBeHidden();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/en\/jwt-decode\/$/);
  await expect(side.locator('[aria-current="page"]')).toContainText('JWT');
});

test('sidebar: switching tools keeps the search and changes only the current tool', async ({ page }) => {
  await page.goto('/en/tools/');
  const input = page.locator('#side-q');
  await input.fill('json');
  const links = page.locator('[data-side] .side-link:visible');
  await expect(links.first()).toContainText('JSON');
  const count = await links.count();
  await links.filter({ hasText: 'JSON diff' }).click();
  await expect(page).toHaveURL(/\/en\/json-diff\/$/);
  await expect(input).toHaveValue('json');
  await expect(links).toHaveCount(count);
  await expect(page.locator('[data-side] [aria-current="page"]')).toHaveText('JSON diff');
  await input.press('Escape');
  await expect(input).toHaveValue('');
  await expect(page.locator('details[data-cat="images"]')).toHaveJSProperty('open', false);
});

test('sidebar: on a phone the tools index is the list, a tool page has a drawer @mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/en/tools/');
  await expect(page.locator('#side-q')).toBeInViewport();
  await expect(page.locator('[data-action="menu"]')).toBeHidden();
});

test('sidebar: a drawer on phones that searches in the page language @mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto('/hi/json-format/');
  const menu = page.locator('[data-action="menu"]');
  const input = page.locator('#side-q');
  await expect(input).not.toBeInViewport();
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await expect(input).toBeFocused();
  await expect(page.locator('[data-main]')).toHaveJSProperty('inert', true);
  await input.fill('इमेज');
  await expect(page.locator('[data-side] .side-link:visible').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(input).toHaveValue('');
  await page.keyboard.press('Escape');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toBeFocused();
  await expect(page.locator('[data-main]')).toHaveJSProperty('inert', false);
});

test('drop sheet: a dropped image offers the image tools and hands the file over', async ({ page }) => {
  await page.goto('/en/');
  const bytes = await import('node:fs').then((fs) => [...fs.readFileSync(png)]);
  await page.evaluate((data) => {
    const dt = new DataTransfer();
    dt.items.add(new File([new Uint8Array(data)], 'gradient.png', { type: 'image/png' }));
    for (const type of ['dragenter', 'dragover', 'drop'])
      window.dispatchEvent(new DragEvent(type, { dataTransfer: dt, bubbles: true, cancelable: true }));
  }, bytes);
  const sheet = page.locator('.drop-sheet');
  await expect(sheet).toBeVisible();
  // Image tools first, then general tools that also take images.
  await expect(sheet.locator('.drop-sheet-item').nth(2)).toBeVisible();
  for (const i of [0, 1, 2]) await expect(sheet.locator('.drop-sheet-item').nth(i)).toContainText(/image|photo/i);
  await expect(sheet.locator('.drop-sheet-item', { hasText: 'Base64' })).toBeVisible();
  // The tool takes the handoff key and drops it from the address bar at once, so a reload
  // doesn't try again; catch the page request itself, then check the key is gone.
  const handoff = page.waitForRequest(/\/en\/image-compress\/\?in=[0-9a-f]{24}$/);
  await sheet.locator('.drop-sheet-item', { hasText: 'Compress images' }).click();
  await handoff;
  await expect(page).toHaveURL(/\/en\/image-compress\/$/);
  await page.locator('.file', { hasText: 'gradient.png' }).waitFor();
  await runTool(page);
  await expect(page.locator('.file', { hasText: 'gradient.png' }).locator('.fst')).toHaveText('Done', { timeout: 30_000 });
});

test('drop sheet: a PDF from the home picker goes to the PDF tools', async ({ page }) => {
  await page.goto('/en/');
  await page
    .locator('input[type="file"][data-pick]')
    .first()
    .setInputFiles(new URL('../src/lib/pdf/fixtures/letters.pdf', import.meta.url).pathname);
  const items = page.locator('.drop-sheet .drop-sheet-item');
  await expect(items.nth(1)).toBeVisible();
  await expect(items.nth(0)).toContainText(/PDF/);
  await expect(items.nth(1)).toContainText(/PDF/);
});

test('an unopened handoff is deleted on the next page load once it expires', async ({ page }) => {
  await page.goto('/en/tools/');
  const keys = () =>
    page.evaluate(
      () =>
        new Promise<string[]>((resolve, reject) => {
          const req = indexedDB.open('squishkit', 1);
          req.onupgradeneeded = () => req.result.createObjectStore('handoff', { keyPath: 'key' });
          req.onerror = () => reject(req.error);
          req.onsuccess = () => {
            const get = req.result.transaction('handoff').objectStore('handoff').getAllKeys();
            get.onsuccess = () => {
              req.result.close();
              resolve(get.result.map(String));
            };
          };
        }),
    );
  await keys(); // creates the store
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const req = indexedDB.open('squishkit', 1);
        req.onsuccess = () => {
          const t = req.result.transaction('handoff', 'readwrite');
          const s = t.objectStore('handoff');
          s.put({ key: 'old', created: Date.now() - 11 * 60_000, items: [{ kind: 'text', text: 'secret' }] });
          s.put({ key: 'fresh', created: Date.now(), items: [{ kind: 'text', text: 'still on its way' }] });
          t.oncomplete = () => {
            req.result.close();
            resolve();
          };
        };
      }),
  );
  expect((await keys()).sort()).toEqual(['fresh', 'old']);
  await page.reload();
  await expect.poll(keys).toEqual(['fresh']);
});

test('favorites and previously used tools stay in this browser', async ({ page }) => {
  await page.goto('/en/word-count/');
  const favs = page.locator('[data-side] [data-favs]');
  await expect(favs).toBeHidden();
  // Starring a tool fills "Favorites" at once, without a reload.
  await page.locator('[data-action="fav"]').first().click();
  await expect(favs).toBeVisible();
  await expect(favs.locator('[data-count]')).toHaveText('1');
  await page.goto('/en/json-format/');
  await page.goto('/en/tools/');
  // Previously used: newest first, at most five.
  const recent = page.locator('[data-side] [data-recent] a');
  await expect(recent).toHaveText(['JSON formatter & validator', 'Word & character counter']);
  // Favorites is a collapsed group until opened.
  await expect(favs.locator('a', { hasText: 'Word' })).toBeHidden();
  await favs.locator('summary').click();
  await expect(favs.locator('a', { hasText: 'Word' })).toBeVisible();
  for (const id of ['base64', 'cron', 'hash-generate', 'jwt-decode', 'url-encode']) await page.goto(`/en/${id}/`);
  await page.goto('/en/tools/');
  await expect(recent).toHaveCount(5);
});

test('the dashboard starts with every group collapsed; a tool opens only its own group', async ({ page }) => {
  await page.goto('/en/tools/');
  await expect(page.locator('[data-side] details[data-cat][open]')).toHaveCount(0);
  await page.goto('/en/pdf-merge/');
  await expect(page.locator('[data-side] details[data-cat][open]')).toHaveCount(1);
  await expect(page.locator('[data-side] details#pdf')).toHaveAttribute('open', '');
});

test('theme toggle and language switch keep the page', async ({ page }) => {
  await page.goto('/en/text-diff/');
  const html = page.locator('html');
  const before = await html.getAttribute('data-theme');
  await page.locator('[data-action="theme"]').first().click();
  await expect(html).not.toHaveAttribute('data-theme', before ?? '');
  await page.locator('details[data-menu] summary').first().click();
  await page.locator('details[data-menu] a[data-lang="ar"]').click();
  await expect(page).toHaveURL(/\/ar\/text-diff\/$/);
  await expect(html).toHaveAttribute('dir', 'rtl');
});

test('send to: a text tool and a generator hand their output to another tool', async ({ page }) => {
  await page.goto('/en/sql-format/');
  await page.getByRole('textbox', { name: 'SQL', exact: true }).fill('select a from t');
  const send = page.getByRole('region', { name: 'Send the result to…' });
  await send.getByRole('button').first().click();
  await expect(page).not.toHaveURL(/sql-format/);
  await expect(page).not.toHaveURL(/\?in=/); // the key is read once and removed
  await expect(page.locator('textarea').first()).toHaveValue('SELECT\n  a\nFROM\n  t\n');

  await page.goto('/en/uuid-generator/');
  const first = (await page.getByTestId('results').locator('code').first().textContent()) ?? '';
  expect(first).toMatch(/^[0-9a-f-]{36}$/);
  await page.getByRole('region', { name: 'Send the result to…' }).getByRole('button').first().click();
  await expect(page).not.toHaveURL(/uuid-generator/);
  await expect(page.locator('textarea').first()).toHaveValue(new RegExp(`^${first}`));
});
