import { describe, expect, it } from 'vitest';
import { mergedName } from './logic';

describe('mergedName', () => {
  it('is based on the first file', () => {
    expect(mergedName(['Report.PDF', 'b.pdf'])).toBe('Report-merged.pdf');
    expect(mergedName(['रिपोर्ट.pdf'])).toBe('रिपोर्ट-merged.pdf');
  });
  it('has a fallback', () => {
    expect(mergedName([])).toBe('merged.pdf');
    expect(mergedName(['.pdf'])).toBe('merged-merged.pdf');
  });
});
