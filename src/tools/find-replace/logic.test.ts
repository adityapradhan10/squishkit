import { describe, expect, it } from 'vitest';
import { applyRules, emptyRule, type Rule } from './logic';

const r = (o: Partial<Rule>): Rule => ({ ...emptyRule, ...o });

describe('applyRules', () => {
  it('replaces plain text case-insensitively by default, literally', () => {
    expect(applyRules('Cat cat CAT', [r({ find: 'cat', replace: 'dog' })])).toEqual({ text: 'dog dog dog', results: [{ count: 3 }] });
    expect(applyRules('a.b.c', [r({ find: '.', replace: '$&$1' })]).text).toBe('a$&$1b$&$1c');
  });
  it('respects match case and whole words, in any script', () => {
    expect(applyRules('Cat cat category', [r({ find: 'cat', replace: 'dog', matchCase: true, wholeWord: true })]).text).toBe('Cat dog category');
    expect(applyRules('café caféine', [r({ find: 'café', replace: 'tea', wholeWord: true })]).text).toBe('tea caféine');
    expect(applyRules('नमस्ते दुनिया नमस्तेजी', [r({ find: 'नमस्ते', replace: 'हैलो', wholeWord: true })]).text).toBe('हैलो दुनिया नमस्तेजी');
  });
  it('supports regular expressions with groups, anchors per line and \\n in the replacement', () => {
    const rule = r({ find: '^(\\w+)=(\\d+)$', replace: '$2 → $1', regex: true });
    expect(applyRules('a=1\nb=22\nc=x', [rule])).toEqual({ text: '1 → a\n22 → b\nc=x', results: [{ count: 2 }] });
    expect(applyRules('a, b', [r({ find: ',\\s*', replace: '\\n', regex: true })]).text).toBe('a\nb');
    expect(applyRules('2024-12-04', [r({ find: '(?<y>\\d{4})-(?<m>\\d\\d)-(?<d>\\d\\d)', replace: '$<d>/$<m>/$<y>', regex: true })]).text).toBe('04/12/2024');
  });
  it('applies rules in order and reports errors per rule', () => {
    const res = applyRules('one two', [r({ find: 'one', replace: 'two' }), r({ find: '(', regex: true }), r({ find: 'two', replace: '2' })]);
    expect(res.text).toBe('2 2');
    expect(res.results[0]).toEqual({ count: 1 });
    expect(res.results[1]).toHaveProperty('error');
    expect(res.results[2]).toEqual({ count: 2 });
  });
  it('skips empty rules and handles empty text', () => {
    expect(applyRules('abc', [emptyRule])).toEqual({ text: 'abc', results: [{ count: 0 }] });
    expect(applyRules('', [r({ find: 'a', replace: 'b' })])).toEqual({ text: '', results: [{ count: 0 }] });
  });
});
