import { describe, expect, it } from 'vitest';
import { cleanText, defaultOptions, type CleanOptions } from './logic';

const opts = (o: Partial<CleanOptions> = {}): CleanOptions => ({ ...defaultOptions, ...o });

describe('cleanText', () => {
  it('fixes line endings, invisible characters and odd spaces by default', () => {
    const r = cleanText('a\r\nb\u200Bc\u00A0d\uFEFF', opts());
    expect(r.text).toBe('a\nbc d');
    expect(r.counts).toEqual({ lineEndings: 1, invisible: 2, spaces: 1 });
  });
  it('keeps zero-width joiners that Hindi, Arabic and emoji need', () => {
    const s = 'क्\u200Dष 👩\u200D💻 ل\u200Cا';
    expect(cleanText(s, opts()).text).toBe(s);
  });
  it('trims lines and collapses inner spaces, but keeps indentation-free tabs inside text alone when single', () => {
    const r = cleanText('  hello    world  \n\tsecond\tline ', opts());
    expect(r.text).toBe('hello world\nsecond\tline');
  });
  it('collapses or removes blank lines', () => {
    const s = '\n\none\n\n\n\ntwo\n \nthree';
    expect(cleanText(s, opts()).text).toBe('one\n\ntwo\n\nthree');
    expect(cleanText(s, opts({ blankLines: 'remove' })).text).toBe('one\ntwo\nthree');
    expect(cleanText(s, opts({ blankLines: 'keep', trimLines: false })).text).toBe(s);
  });
  it('joins hard-wrapped lines inside paragraphs', () => {
    expect(cleanText('first line\nsame paragraph\n\nnext', opts({ joinLines: true })).text).toBe('first line same paragraph\n\nnext');
  });
  it('straightens smart quotes, dashes and ellipses', () => {
    const r = cleanText('“Hi” — it’s… «ok»', opts({ quotes: true }));
    expect(r.text).toBe('"Hi" - it\'s... "ok"');
    expect(r.counts.quotes).toBe(7);
  });
  it('removes Latin accents but never Devanagari vowel signs', () => {
    expect(cleanText('Crème brûlée, Ñandú', opts({ accents: true })).text).toBe('Creme brulee, Nandu');
    expect(cleanText('नमस्ते दुनिया', opts({ accents: true })).text).toBe('नमस्ते दुनिया');
    expect(cleanText('مَرْحَبًا', opts({ accents: true })).text).toBe('مَرْحَبًا');
  });
  it('leaves clean text and empty input alone', () => {
    expect(cleanText('', opts())).toEqual({ text: '', counts: {} });
    expect(cleanText('Already clean.\nYes.', opts())).toEqual({ text: 'Already clean.\nYes.', counts: {} });
  });
});
