import { describe, expect, it } from 'vitest';
import { captureNames, normalizeFlags, runRegex, segments } from './logic';

describe('runRegex', () => {
  it('finds all matches with groups and names', () => {
    const r = runRegex('(?<user>\\w+)@(\\w+)\\.com', 'g', 'a@b.com, cc@dd.com', null);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.matches.map((m) => [m.index, m.text])).toEqual([
      [0, 'a@b.com'],
      [9, 'cc@dd.com'],
    ]);
    expect(r.matches[1]!.groups).toEqual(['cc', 'dd']);
    expect(r.matches[1]!.named).toEqual({ user: 'cc' });
    expect(r.groupNames).toEqual(['user', null]);
    expect(captureNames('(a)(?:b)(?<x>c)\\((?=d)[(](?<!e)(f)')).toEqual([null, 'x', null]);
  });
  it('without g finds the first match only; optional groups are null', () => {
    const r = runRegex('a(x)?', '', 'aa', null);
    expect(r.ok && r.matches).toEqual([{ index: 0, end: 1, text: 'a', groups: [null], named: {} }]);
  });
  it('replaces with $1 and $<name>, and handles Unicode', () => {
    expect(runRegex('(?<y>\\d{4})-(\\d\\d)', 'g', '2024-12', '$2/$<y>')).toMatchObject({ replaced: '12/2024' });
    const r = runRegex('\\p{Script=Devanagari}+', 'gu', 'hi नमस्ते दुनिया', null);
    expect(r.ok && r.matches.map((m) => m.text)).toEqual(['नमस्ते', 'दुनिया']);
  });
  it('reports a bad pattern and caps huge match counts', () => {
    expect(runRegex('(', '', 'x', null)).toMatchObject({ ok: false });
    const r = runRegex('', 'g', 'x'.repeat(10_000), null);
    expect(r.ok && r.truncated).toBe(true);
  });
  it('flags and highlighting', () => {
    expect(normalizeFlags(['v', 'g', 'u', 'i'])).toBe('giv');
    const r = runRegex('o', 'g', 'foo bar', null);
    expect(r.ok && segments('foo bar', r.matches)).toEqual([
      { text: 'f', match: null },
      { text: 'o', match: 0 },
      { text: 'o', match: 1 },
      { text: ' bar', match: null },
    ]);
  });
});
