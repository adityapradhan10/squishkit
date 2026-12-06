import { describe, expect, it } from 'vitest';
import { localeMeta, locales } from './locales';

describe('localeMeta', () => {
  // Pages are rendered in Node and hydrated in the browser, so every engine must format the same
  // way. Safari defaults Arabic to Arabic-Indic digits; the Intl tag pins Western digits.
  it.each(locales)('%s formats numbers with Western digits on every engine', (l) => {
    const { intl } = localeMeta[l];
    expect(new Intl.NumberFormat(intl).resolvedOptions().numberingSystem).toBe('latn');
    if (l === 'ar') expect(intl).toMatch(/-u-nu-latn$/);
  });
  it('keeps lang and hreflang free of Unicode extensions', () => {
    for (const l of locales) expect(localeMeta[l].tag).not.toContain('-u-');
  });
});
