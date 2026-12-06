import { describe, expect, it } from 'vitest';
import { comments, format } from './logic';
import type { Options, Result } from './options';

const base: Options = { indent: 2, indentSeq: true, sortKeys: false, block: false, unquote: false, lineWidth: '0' };
const out = (text: string, o: Partial<Options> = {}) => {
  const r: Result = format(text, { ...base, ...o });
  if (r.ok !== true) throw new Error(JSON.stringify(r));
  return r;
};

describe('format', () => {
  it('re-indents and keeps comments, blank lines, anchors and quotes', () => {
    const src = '# config\nname:   "api"   # trailing\nenv:\n    REGION: \'ap-south-1\'\n\nbase: &b\n    a: 1\nuse:\n    <<: *b\nlist:\n- x\n';
    expect(out(src).output).toBe('# config\nname: "api" # trailing\nenv:\n  REGION: \'ap-south-1\'\n\nbase: &b\n  a: 1\nuse:\n  <<: *b\nlist:\n  - x\n');
    expect(out(src, { indentSeq: false }).output).toContain('list:\n- x\n');
  });
  it('reports unchanged input', () => {
    expect(out('a: 1\nb:\n  - x\n').unchanged).toBe(true);
    expect(out('a:   1\n').unchanged).toBe(false);
  });
  it('sorts keys at every level, keeping the header comment on top', () => {
    expect(out('# head\nz: 1\n\na:\n  y: 2\n  b: 3\n', { sortKeys: true }).output).toBe('# head\na:\n  b: 3\n  y: 2\nz: 1\n');
  });
  it('expands flow collections and drops needless quotes, but not ones YAML 1.1 needs', () => {
    const r = out('ports: [80, 443]\nenv: {A: "x", B: "yes", C: "1:20", D: "007", E: "राम", F: "a: b"}\n', { block: true, unquote: true });
    expect(r.output).toBe('ports:\n  - 80\n  - 443\nenv:\n  A: x\n  B: "yes"\n  C: "1:20"\n  D: "007"\n  E: राम\n  F: "a: b"\n');
    expect(out('a: [1, 2]\n').output).toBe('a: [1, 2]\n');
  });
  it('keeps several documents with their markers', () => {
    const r = out('a: 1\n---\nb:    2\n');
    expect(r.output).toBe('a: 1\n---\nb: 2\n');
    expect(r.documents).toBe(2);
  });
  it('folds long strings only when asked', () => {
    const long = `t: ${'word '.repeat(30).trim()}\n`;
    expect(out(long).output).toBe(long);
    expect(out(long, { lineWidth: '80' }).output.split('\n').length).toBeGreaterThan(2);
  });
  it('warns about yes/no/on/off that older YAML readers turn into booleans', () => {
    expect(out('country: no\nok: "yes"\nlist:\n  - on\n').warnings).toEqual([
      { code: 'yaml11', line: 1, value: 'no' },
      { code: 'yaml11', line: 4, value: 'on' },
    ]);
  });
  it('points at errors', () => {
    expect(format('a: 1\na: 2\n', base)).toMatchObject({ ok: false, code: 'DUPLICATE_KEY', line: 2, column: 1 });
    expect(format('a:\n\t- b\n', base)).toMatchObject({ ok: false, code: 'TAB_AS_INDENT', line: 2 });
    expect(format('a: [1, 2\n', base)).toMatchObject({ ok: false });
    expect(format('a: *nope\n', base)).toMatchObject({ ok: false, code: 'BAD_ALIAS' });
  });
  it('empty, BOM, comments only, and a big file', () => {
    expect(format(' \n', base)).toEqual({ ok: 'empty' });
    expect(out('\uFEFFa:  1\n').output).toBe('a: 1\n');
    expect(out('# only a comment\n').output).toBe('# only a comment\n');
    const big = Array.from({ length: 20_000 }, (_, i) => `k${i}:\n    v: ${i}`).join('\n');
    expect(out(big).output.split('\n')).toHaveLength(40_001);
  });
  it('finds comments with the YAML lexer, not by searching for #', () => {
    expect(comments('a: "#x" # real\nb: c#d\n# own\n')).toEqual(['# real', '# own']);
  });
});
