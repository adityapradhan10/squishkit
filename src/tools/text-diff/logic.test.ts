import { describe, expect, it } from 'vitest';
import { diffTexts, unifiedPatch, type Options } from './logic';

const lines: Options = { mode: 'lines', ignoreWhitespace: false, ignoreCase: false };

const signs = (r: ReturnType<typeof diffTexts>) =>
  r.kind === 'rows' ? r.rows.map((x) => ('fold' in x ? `~${x.fold}` : x.sign + x.segs.map((s) => s.text).join(''))) : [];

describe('diffTexts (lines)', () => {
  it('finds added, removed and changed lines', () => {
    const r = diffTexts('a\nb\nc\n', 'a\nB\nc\nd\n', lines);
    expect(signs(r)).toEqual([' a', '-b', '+B', ' c', '+d']);
    expect(r).toMatchObject({ added: 2, removed: 1, identical: false });
  });
  it('highlights changed words inside a changed line', () => {
    const r = diffTexts('the quick fox', 'the slow fox', lines);
    if (r.kind !== 'rows') throw new Error();
    const plus = r.rows.find((x) => 'sign' in x && x.sign === '+');
    expect(plus && 'segs' in plus && plus.segs.filter((s) => s.kind === 'add').map((s) => s.text)).toEqual(['slow']);
  });
  it('ignores a missing newline at the end', () => {
    expect(signs(diffTexts('a\nb', 'a\nB\nc\n', lines))).toEqual([' a', '-b', '+B', '+c']);
  });
  it('reports identical texts', () => {
    expect(diffTexts('same\n', 'same\n', lines)).toMatchObject({ identical: true, added: 0, removed: 0 });
  });
  it('can ignore whitespace and case', () => {
    expect(diffTexts('  a b\n', 'a b  \n', { ...lines, ignoreWhitespace: true })).toMatchObject({ identical: true });
    expect(diffTexts('Hello\n', 'hello\n', { ...lines, ignoreCase: true })).toMatchObject({ identical: true });
  });
  it('treats CRLF and LF the same', () => {
    expect(diffTexts('a\r\nb\r\n', 'a\nb\n', lines)).toMatchObject({ identical: true });
  });
  it('folds long unchanged stretches but keeps context', () => {
    const base = Array.from({ length: 50 }, (_, i) => `line ${i}`);
    const changed = [...base];
    changed[25] = 'changed';
    const s = signs(diffTexts(base.join('\n'), changed.join('\n'), lines));
    expect(s).toContain('~22');
    expect(s).toContain('-line 25');
    expect(s).toContain('+changed');
    expect(s.filter((x) => x.startsWith(' ')).length).toBe(6);
  });
  it('handles empty sides', () => {
    expect(signs(diffTexts('', 'x\ny', lines))).toEqual(['+x', '+y']);
    expect(signs(diffTexts('x', '', lines))).toEqual(['-x']);
  });
});

describe('diffTexts (words, chars)', () => {
  it('diffs words, including non-Latin text', () => {
    const r = diffTexts('नमस्ते दुनिया', 'नमस्ते भारत', { mode: 'words', ignoreWhitespace: false, ignoreCase: false, locale: 'hi' });
    expect(r).toMatchObject({ kind: 'inline', added: 1, removed: 1 });
  });
  it('diffs Chinese words without spaces', () => {
    const r = diffTexts('我喜欢编程', '我讨厌编程', { mode: 'words', ignoreWhitespace: false, ignoreCase: false, locale: 'zh-Hans' });
    expect(r.kind === 'inline' && r.segs.filter((s) => s.kind !== 'same').map((s) => s.text)).toEqual(['喜欢', '讨厌']);
  });
  it('diffs characters by grapheme', () => {
    const r = diffTexts('नमस्ते', 'नमस्कार', { mode: 'chars', ignoreWhitespace: false, ignoreCase: false, locale: 'hi' });
    expect(r.kind === 'inline' && r.segs.every((s) => !/^[\u093e-\u094d]/.test(s.text))).toBe(true);
  });
  it('diffs characters', () => {
    const r = diffTexts('colour', 'color', { mode: 'chars', ignoreWhitespace: false, ignoreCase: false });
    expect(r).toMatchObject({ kind: 'inline', removed: 1, added: 0 });
  });
});

describe('unifiedPatch', () => {
  it('produces a standard patch', () => {
    const p = unifiedPatch('a\nb\n', 'a\nc\n', ['old.txt', 'new.txt']);
    expect(p).toContain('--- old.txt');
    expect(p).toContain('+++ new.txt');
    expect(p).toContain('-b\n+c');
  });
});
