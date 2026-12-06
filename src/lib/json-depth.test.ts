import { describe, expect, it } from 'vitest';
import { MAX_JSON_DEPTH, tooDeepAt } from './json-depth';

describe('tooDeepAt', () => {
  it('finds the first bracket past the limit', () => {
    expect(tooDeepAt('[[[]]]', 2)).toBe(2);
    expect(tooDeepAt('[[]]', 2)).toBe(-1);
    expect(tooDeepAt('{"a":{"b":[1]}}', 3)).toBe(-1);
    expect(tooDeepAt('['.repeat(MAX_JSON_DEPTH + 1))).toBe(MAX_JSON_DEPTH);
  });
  it('ignores brackets inside strings, including after escaped quotes', () => {
    expect(tooDeepAt('["[[[[", "\\"[[[["]', 1)).toBe(-1);
    expect(tooDeepAt('[[["\\\\"]]]', 2)).toBe(2);
  });
});
