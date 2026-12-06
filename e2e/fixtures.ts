/**
 * Shared Playwright fixtures. Every e2e test (site and tools) imports `test` from here, so every
 * flow is checked for the privacy rule: the page, its popups and the service worker may only make
 * GET requests to their own origin, open no WebSockets, load every subresource successfully, and
 * trigger no CSP violations, console errors or uncaught errors.
 *
 * `page.goto` also waits until every island has hydrated, so a test never types into server HTML
 * that React is about to take over.
 */
import { test as base, expect, type Page, type Request, type Response } from '@playwright/test';

export const test = base.extend<{ guard: undefined; allowErrors: RegExp[] }>({
  page: async ({ page }, use) => {
    const goto = page.goto.bind(page);
    page.goto = async (...args) => {
      const res = await goto(...args);
      // Astro removes the `ssr` attribute from an island once it has hydrated.
      await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'), undefined, { timeout: 10_000 });
      return res;
    };
    await use(page);
  },
  /** Console or uncaught errors a test expects (e.g. a codec reporting the corrupt file the test feeds it). */
  allowErrors: [[], { option: true }],
  guard: [
    async ({ page, baseURL, allowErrors }, use, testInfo) => {
      const origin = new URL(baseURL!).origin;
      const problems: string[] = [];
      const context = page.context();
      const pages = new Set<string>();
      const loaded = new Set<string>();
      // Context-level, so requests from popups and the service worker are checked too.
      const onRequest = (r: Request) => {
        const url = r.url();
        if (r.isNavigationRequest()) pages.add(url);
        if (/^(blob|data):/.test(url)) return;
        const from = r.serviceWorker() ? ' (from the service worker)' : '';
        if (new URL(url).origin !== origin) problems.push(`request to another origin${from}: ${r.method()} ${url}`);
        else if (r.method() !== 'GET') problems.push(`non-GET request${from}: ${r.method()} ${url}`);
      };
      // A missing font, WASM file or chunk is a broken page even if nothing throws. Pages a test
      // opens are exempt (a 404 page on purpose), including the service worker's fetch of them.
      const onResponse = (res: Response) => {
        const req = res.request();
        if (req.isNavigationRequest()) pages.add(req.url());
        if (res.status() < 400) loaded.add(res.url());
        if (res.status() >= 400 && !req.isNavigationRequest() && !pages.has(req.url())) problems.push(`HTTP ${res.status()} for ${req.method()} ${res.url()}`);
      };
      // Page-level checks, for the test's page and any popup it opens. A request the CSP blocks
      // never reaches the network, so its console report is the only trace.
      const watch = (p: Page) => {
        p.on('websocket', (ws) => problems.push(`WebSocket opened: ${ws.url()}`));
        p.on('console', (m) => {
          // Firefox logs a service-worker fetch that a navigation cuts off (the page re-fetching
          // files it already loaded, to keep an offline copy) as a failed load. A file that never
          // loaded at all is still reported.
          const cut = /^\[JavaScript Error: "Failed to load ‘([^’]+)’\. A ServiceWorker intercepted the request/.exec(m.text());
          if (cut && loaded.has(cut[1]!)) return;
          if (/Content Security Policy|Refused to/i.test(m.text())) problems.push(`CSP: ${m.text()}`);
          else if (
            m.type() === 'error' &&
            // Failed loads are judged by status above (a test may open a 404 page on purpose).
            !/net::ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(m.text()) &&
            !allowErrors.some((re) => re.test(m.text()))
          )
            problems.push(`console error: ${m.text()}`);
        });
        p.on('pageerror', (e) => {
          // Chromium reports a skipped cross-document view transition (a new navigation while the
          // page-switch fade still runs) as uncaught even when every exposed promise is handled
          // (see Base.astro). It is a cosmetic animation being dropped, not a page error.
          if (/^Transition was aborted because of invalid state/.test(e.message)) return;
          // WebKit reports a same-origin fetch that a navigation cancels (a link prefetch, whose
          // promise is handled) as uncaught "Fetch API cannot load <url> due to access control
          // checks". A request to another origin is still caught by the request listener above.
          const cancelled = /^Fetch API cannot load (\S+) due to access control checks\./.exec(e.stack ?? '');
          if (cancelled && new URL(cancelled[1]!).origin === origin) return;
          if (allowErrors.some((re) => re.test(e.message))) return;
          problems.push(`uncaught: ${e.message}`);
        });
      };
      context.on('request', onRequest);
      context.on('response', onResponse);
      context.on('page', watch);
      watch(page);
      await use(undefined);
      context.off('request', onRequest);
      context.off('response', onResponse);
      context.off('page', watch);
      if (problems.length) await testInfo.attach('network-guard', { body: problems.join('\n') });
      expect(problems, 'network/CSP guard').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };

/**
 * Presses a file tool's action button (Compress, Crop…) and waits until the run has finished.
 * Heavy tools only run when asked; this is what a person does after adding files or changing options.
 */
export async function runTool(page: Page, timeout = 60_000) {
  await page.locator('.ws-act button:has(kbd)').click();
  await expect(page.locator('.ws-act')).not.toHaveAttribute('data-busy', /.*/, { timeout });
}
