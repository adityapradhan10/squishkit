import AxeBuilder from '@axe-core/playwright';
import { expect, runTool, test } from './fixtures';

/** One page per template, in both themes and both directions. */
const PAGES = [
  '/',
  '/LANG/',
  '/LANG/tools/',
  '/LANG/about/',
  '/LANG/privacy-policy/',
  '/LANG/text-diff/',
  '/LANG/uuid-generator/',
  '/LANG/jwt-decode/',
  '/LANG/image-compress/',
  '/LANG/pdf-split/',
];
const png = new URL('../src/tools/image-compress/fixtures/gradient.png', import.meta.url).pathname;
const pdf = new URL('../src/lib/pdf/fixtures/letters.pdf', import.meta.url).pathname;

for (const lang of ['en', 'ar']) {
  for (const scheme of ['light', 'dark'] as const) {
    test(`axe: ${lang} ${scheme}`, async ({ page }) => {
      test.slow(); // ten pages, two of them running a tool
      await page.emulateMedia({ colorScheme: scheme });
      const failures: string[] = [];
      for (const template of PAGES) {
        const path = template.replace('LANG', lang);
        await page.goto(path);
        // Show the result states too, not only the empty forms.
        if (path.endsWith('/image-compress/')) {
          await page.locator('input[type="file"]').setInputFiles(png);
          await runTool(page);
          await page.locator('.fst.ok').first().waitFor({ timeout: 30_000 });
        } else if (path.endsWith('/pdf-split/')) {
          await page.locator('input[type="file"]').setInputFiles(pdf);
          await page.locator('.thumb button').first().waitFor({ timeout: 20_000 });
        } else if (path.endsWith('/jwt-decode/')) {
          await page
            .getByRole('button', { name: /example|مثال/i })
            .first()
            .click()
            .catch(() => {});
        }
        expect(await page.locator('html').getAttribute('data-theme')).toBe(scheme);
        const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        for (const v of result.violations)
          failures.push(
            `${path} ${v.id} (${v.impact}): ${v.nodes
              .map((n) => n.target.join(' '))
              .slice(0, 3)
              .join(' | ')}`,
          );
      }
      expect(failures).toEqual([]);
    });
  }
}

// The phone drawer and a filtered list are states the page sweep above never reaches.
for (const lang of ['en', 'ar']) {
  test(`axe: ${lang} sidebar drawer with a search`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 800 });
    await page.goto(`/${lang}/json-format/`);
    await page.locator('[data-action="menu"]').click();
    await page.locator('#side-q').fill('json');
    await page.locator('[data-side] .side-link:visible').first().waitFor();
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).slice(0, 3).join(' | ')}`)).toEqual([]);
  });
}
