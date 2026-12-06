import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { headerCsp } from '../src/config/csp';
import { site } from '../src/config/site';
import { builtFile, foreignRequests, headerProblems, redirectProblems } from './smoke';

const origin = 'https://example.test';

describe('foreignRequests', () => {
  it('allows GETs to our origin and local blob:/data: URLs', () => {
    const seen = [
      { method: 'GET', url: `${origin}/en/` },
      { method: 'GET', url: 'blob:https://example.test/1234' },
      { method: 'GET', url: 'data:image/png;base64,AA==' },
    ];
    expect(foreignRequests(seen, origin)).toEqual([]);
  });

  it('reports other origins and non-GET requests', () => {
    const seen = [
      { method: 'GET', url: 'https://static.cloudflareinsights.com/beacon.min.js' },
      { method: 'POST', url: `${origin}/cdn-cgi/rum` },
    ];
    expect(foreignRequests(seen, origin)).toEqual([
      'GET https://static.cloudflareinsights.com/beacon.min.js',
      `POST ${origin}/cdn-cgi/rum`,
    ]);
  });
});

describe('headerProblems', () => {
  const headers = (h: Record<string, string>) => (name: string) => h[name] ?? null;

  it('passes our CSP with HSTS', () => {
    const ok = { 'content-security-policy': headerCsp, 'strict-transport-security': 'max-age=31536000; includeSubDomains' };
    expect(headerProblems(headers(ok))).toEqual([]);
  });

  it('reports a different CSP and missing HSTS', () => {
    expect(headerProblems(headers({ 'content-security-policy': "default-src 'self'" }))).toHaveLength(2);
  });
});

describe('redirectProblems', () => {
  it('accepts a permanent redirect to the expected address', () => {
    expect(redirectProblems(301, 'https://example.test/en/', 'https://example.test/en/')).toEqual([]);
    expect(redirectProblems(308, 'https://example.test/en/', 'https://example.test/en/')).toEqual([]);
  });

  it('rejects temporary redirects, wrong targets and no redirect', () => {
    expect(redirectProblems(302, 'https://example.test/en/', 'https://example.test/en/')).toHaveLength(1);
    expect(redirectProblems(301, 'https://example.test/', 'https://example.test/en/')).toHaveLength(1);
    expect(redirectProblems(200, null, 'https://example.test/en/')).toEqual(['expected 301 to https://example.test/en/, got 200 to nowhere']);
  });
});

it('maps a page path to its built file', () => {
  expect(builtFile('/')).toBe('dist/index.html');
  expect(builtFile('/en/tools/')).toBe('dist/en/tools/index.html');
});

it('deploys to the domain in site.ts', () => {
  // wrangler.jsonc can't import site.ts, so this keeps the name in one place (CLAUDE.md rule 5).
  const config = readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8');
  expect(config).toContain(`"pattern": "${site.domain}"`);
});
