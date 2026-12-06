import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { formatJson, lineColumn } from './logic';

const pretty2 = { mode: 'pretty', indent: '2', sortKeys: false } as const;
const minify = { mode: 'minify', indent: '2', sortKeys: false } as const;

const out = (text: string, o: Parameters<typeof formatJson>[1] = pretty2) => {
  const r = formatJson(text, o);
  if (r.ok !== true) throw new Error(JSON.stringify(r));
  return r.output;
};

describe('formatJson', () => {
  it('pretty-prints with 2, 4 spaces or tabs', () => {
    expect(out('{"a":1,"b":[1,2]}')).toBe('{\n  "a": 1,\n  "b": [\n    1,\n    2\n  ]\n}\n');
    expect(out('{"a":{"b":1}}', { ...pretty2, indent: '4' })).toBe('{\n    "a": {\n        "b": 1\n    }\n}\n');
    expect(out('[1]', { ...pretty2, indent: 'tab' })).toBe('[\n\t1\n]\n');
  });
  it('minifies', () => {
    expect(out('{\n  "a" : [ 1 , { } , [ ] ] ,\n "b": "x y"\n}', minify)).toBe('{"a":[1,{},[]],"b":"x y"}');
  });
  it('never changes numbers or string escapes', () => {
    const src = '{"big":12345678901234567890,"dec":0.10,"exp":1E+400,"s":"\\u00e9\\n\\"","neg":-0}';
    expect(out(src, minify)).toBe(src);
  });
  it('sorts keys recursively without touching arrays', () => {
    expect(out('{"b":1,"a":{"d":1,"c":2},"z":[3,1]}', { ...minify, sortKeys: true })).toBe('{"a":{"c":2,"d":1},"b":1,"z":[3,1]}');
  });
  it('keeps non-Latin text as-is', () => {
    expect(out('{"नाम":"परीक्षण","名字":"测试","اسم":"اختبار"}', minify)).toBe('{"नाम":"परीक्षण","名字":"测试","اسم":"اختبار"}');
  });
  it('accepts scalars and a byte-order mark', () => {
    expect(out('﻿  "x" ', minify)).toBe('"x"');
    expect(out('null', minify)).toBe('null');
  });
  it('reports the first error with line and column', () => {
    const r = formatJson('{\n  "a": 1,\n  "b" 2\n}', pretty2);
    expect(r).toMatchObject({ ok: false, error: { code: 'ColonExpected', line: 3, column: 7 } });
  });
  it('rejects trailing commas and comments (strict JSON)', () => {
    expect(formatJson('[1,]', pretty2).ok).toBe(false);
    expect(formatJson('{"a":1 // c\n}', pretty2).ok).toBe(false);
  });
  it('reports truncated input', () => {
    expect(formatJson('{"a": [1, 2', pretty2)).toMatchObject({ ok: false, error: { code: 'CloseBracketExpected' } });
  });
  it('treats blank input as empty, not an error', () => {
    expect(formatJson('  \n ', pretty2)).toEqual({ ok: 'empty' });
  });
  it('handles a large document', () => {
    const big = JSON.stringify(Array.from({ length: 50_000 }, (_, i) => ({ id: i, name: `item ${i}`, tags: ['a', 'b'] })));
    const r = formatJson(big, minify);
    expect(r.ok).toBe(true);
    if (r.ok === true) expect(r.output).toBe(big);
  });
  it('formats the fixture', () => {
    const text = readFileSync(new URL('./fixtures/sample.json', import.meta.url), 'utf8');
    expect(out(text, minify)).toBe(JSON.stringify(JSON.parse(text)));
  });
});

describe('lineColumn', () => {
  it('is 1-based', () => {
    expect(lineColumn('ab\ncd', 0)).toEqual({ line: 1, column: 1 });
    expect(lineColumn('ab\ncd', 4)).toEqual({ line: 2, column: 2 });
  });
});

describe('deep nesting', () => {
  it('refuses past the limit instead of overflowing the stack', () => {
    const deep = '['.repeat(5000) + ']'.repeat(5000);
    expect(formatJson(deep, pretty2)).toMatchObject({ ok: false, error: { code: 'TooDeep', offset: 500, line: 1, column: 501 } });
    const ok = '['.repeat(400) + ']'.repeat(400);
    expect(formatJson(ok, { ...pretty2, mode: 'minify' })).toMatchObject({ ok: true, output: ok });
  });
});
