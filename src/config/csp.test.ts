import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cspDirectives, headerCsp } from './csp';

describe('privacy fence', () => {
  it('_headers sends exactly the header CSP', () => {
    const file = readFileSync(new URL('../../public/_headers', import.meta.url), 'utf8');
    const line = file.split('\n').find((l) => l.trim().startsWith('Content-Security-Policy:'));
    expect(line?.trim()).toBe(`Content-Security-Policy: ${headerCsp}`);
  });
  it('_headers pins HTTPS for a year', () => {
    const file = readFileSync(new URL('../../public/_headers', import.meta.url), 'utf8');
    expect(file).toMatch(/^ {2}Strict-Transport-Security: max-age=31536000; includeSubDomains$/m);
  });
  it('only allows same-origin network requests', () => {
    expect(headerCsp).toContain("default-src 'self'");
    expect(headerCsp).toContain("connect-src 'self'");
    expect(headerCsp).toContain("form-action 'none'");
    expect(headerCsp).not.toMatch(/https?:/);
    expect(headerCsp).not.toContain("'unsafe-eval'");
    for (const d of cspDirectives) expect(d).not.toMatch(/\*|https?:/);
  });
});
