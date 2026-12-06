import { describe, expect, it } from 'vitest';
import { dedupeLines, defaultOptions, type DedupeOptions } from './logic';

const run = (text: string, o: Partial<DedupeOptions> = {}, tag = 'en') => dedupeLines(text, { ...defaultOptions, ...o }, tag);

describe('dedupeLines', () => {
  const s = 'apple\nBanana\napple \n\nbanana\ncherry\napple\n';
  it('keeps the first of each line, trimming and dropping blanks by default', () => {
    const r = run(s);
    expect(r.lines).toEqual(['apple', 'Banana', 'banana', 'cherry']);
    expect(r).toMatchObject({ total: 6, distinct: 4, removed: 2, counts: [3, 1, 1, 1] });
  });
  it('can ignore case and keep the last occurrence', () => {
    expect(run(s, { ignoreCase: true }).lines).toEqual(['apple', 'Banana', 'cherry']);
    expect(run(s, { ignoreCase: true, keep: 'last' }).lines).toEqual(['banana', 'cherry', 'apple']);
  });
  it('can treat surrounding spaces and blank lines as significant', () => {
    expect(run('a\na \n\n\na', { trim: false, dropEmpty: false }).lines).toEqual(['a', 'a ', '']);
  });
  it('lists lines that appear once, or only the repeated ones', () => {
    expect(run(s, { mode: 'once' }).lines).toEqual(['Banana', 'banana', 'cherry']);
    expect(run(s, { mode: 'dupes' }).lines).toEqual(['apple']);
  });
  it('sorts with natural, locale-aware order', () => {
    expect(run('item 10\nitem 2\nÉclair\nzebra\neclair', { sort: 'asc' }).lines).toEqual(['eclair', 'Éclair', 'item 2', 'item 10', 'zebra']);
    expect(run('b\na\nc', { sort: 'desc' }).lines).toEqual(['c', 'b', 'a']);
    expect(run('x\ny\ny\nz\nz\nz', { sort: 'count' }).lines).toEqual(['z', 'y', 'x']);
  });
  it('handles other scripts and empty input', () => {
    expect(run('नमस्ते\nनमस्ते\n你好\nمرحبا\n你好').lines).toEqual(['नमस्ते', '你好', 'مرحبا']);
    expect(run('')).toEqual({ lines: [], total: 0, distinct: 0, removed: 0, counts: [] });
  });
});
