/**
 * The guard must catch what it promises to. Each test breaks one rule on purpose and is marked
 * as expected to fail: if the guard ever stops noticing, the test "unexpectedly passes" and CI fails.
 */
import { test } from './fixtures';

test.describe('network guard catches', () => {
  test.fail();

  test('a request to another origin', async ({ page }) => {
    await page.goto('/en/about/');
    // The CSP blocks it before it leaves; the guard sees both the request and the violation.
    await page.evaluate(() => fetch('https://example.com/').catch(() => undefined));
  });

  test('a missing subresource', async ({ page }) => {
    await page.goto('/en/about/');
    await page.evaluate(() => fetch('/fonts/does-not-exist.woff2').then(() => undefined));
  });

  test('a non-GET request to our own origin', async ({ page }) => {
    await page.goto('/en/about/');
    await page.evaluate(() => fetch('/en/about/', { method: 'POST' }).catch(() => undefined));
  });

  test('a WebSocket', async ({ page }) => {
    await page.goto('/en/about/');
    await page.evaluate(() => {
      try {
        new WebSocket(`ws://${location.host}/`);
      } catch {
        /* the CSP may refuse it outright; opening it is enough */
      }
    });
    await page.waitForTimeout(300);
  });

  test('a popup that reaches another origin', async ({ page }) => {
    await page.goto('/en/about/');
    const popup = page.waitForEvent('popup');
    await page.evaluate(() => window.open('/en/privacy-policy/'));
    await (await popup).evaluate(() => fetch('https://example.com/').catch(() => undefined));
  });
});
