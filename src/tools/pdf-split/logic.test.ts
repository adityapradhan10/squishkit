import { describe, expect, it } from 'vitest';
import { formatPages, groupsFor, outputNames, parsePages, togglePage } from './logic';

describe('parsePages', () => {
  it('reads lists, ranges and open ends', () => {
    expect(parsePages('1-3, 5', 10).pages).toEqual([0, 1, 2, 4]);
    expect(parsePages('8-', 10).pages).toEqual([7, 8, 9]);
    expect(parsePages('-2', 10).pages).toEqual([0, 1]);
    expect(parsePages('3 – 1; 5', 10).pages).toEqual([2, 1, 0, 4]);
    expect(parsePages('2，4、6', 10).pages).toEqual([1, 3, 5]);
    expect(parsePages('1 1 1-2', 10).pages).toEqual([0, 1]);
    expect(parsePages('  ', 10)).toEqual({ pages: [], error: null });
  });
  it('reports bad parts', () => {
    expect(parsePages('1-3, x', 10).error).toEqual({ code: 'syntax', token: 'x' });
    expect(parsePages('-', 10).error).toEqual({ code: 'syntax', token: '-' });
    expect(parsePages('4-12', 10).error).toEqual({ code: 'range', token: '4-12' });
    expect(parsePages('0', 10).error).toEqual({ code: 'range', token: '0' });
  });
});

describe('formatPages', () => {
  it('collapses runs', () => {
    expect(formatPages([4, 0, 1, 2])).toBe('1-3, 5');
    expect(formatPages([])).toBe('');
    expect(formatPages([9])).toBe('10');
  });
  it('round-trips', () => {
    expect(parsePages(formatPages([0, 2, 3, 4, 9]), 10).pages).toEqual([0, 2, 3, 4, 9]);
  });
});

describe('togglePage', () => {
  it('toggles and selects ranges', () => {
    expect(togglePage([0, 1], 1, false, null)).toEqual([0]);
    expect(togglePage([0], 3, false, null)).toEqual([0, 3]);
    expect(togglePage([0], 4, true, 1)).toEqual([0, 1, 2, 3, 4]);
  });
});

describe('groups and names', () => {
  it('groups pages by mode', () => {
    expect(groupsFor('extract', [2, 0], 5, 2)).toEqual([[2, 0]]);
    expect(groupsFor('extract', [], 5, 2)).toEqual([]);
    expect(groupsFor('each', [0, 3], 5, 2)).toEqual([[0], [3]]);
    expect(groupsFor('chunks', [], 5, 2)).toEqual([[0, 1], [2, 3], [4]]);
    expect(groupsFor('chunks', [], 3, 0)).toEqual([[0], [1], [2]]);
  });
  it('names files', () => {
    expect(outputNames('Report.pdf', 'extract', [[0, 1, 2, 4]])).toEqual(['Report-pages-1-3_5.pdf']);
    expect(outputNames('a.pdf', 'each', [[0], [9]])).toEqual(['a-page-1.pdf', 'a-page-10.pdf']);
    expect(outputNames('a.pdf', 'chunks', Array.from({ length: 12 }, () => [0]))[0]).toBe('a-part-01.pdf');
  });
});
