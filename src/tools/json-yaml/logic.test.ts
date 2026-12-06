import { describe, expect, it } from 'vitest';
import { convert, detect } from './logic';

describe('JSON → YAML', () => {
  it('prints block YAML, quoting only what needs it', () => {
    const r = convert('{"name":"Ada","tags":["x","true","123"],"n":1.0,"big":12345678901234567890,"empty":{},"list":[],"nested":{"a":null,"b":false}}', 'auto', 2);
    expect(r).toMatchObject({ ok: true, from: 'json' });
    if (r.ok !== true) return;
    expect(r.output).toBe(
      ['name: Ada', 'tags:', '  - x', '  - "true"', '  - "123"', 'n: 1.0', 'big: 12345678901234567890', 'empty: {}', 'list: []', 'nested:', '  a: null', '  b: false', ''].join('\n'),
    );
  });
  it('keeps non-Latin text and multi-line strings', () => {
    const r = convert('{"हिंदी":"नमस्ते","text":"line one\\nline two"}', 'toYaml', 2);
    expect(r.ok === true && r.output).toContain('हिंदी: नमस्ते');
    expect(r.ok === true && r.output).toContain('text: |-\n  line one\n  line two');
  });
  it('reports duplicate keys and broken JSON with a position', () => {
    expect(convert('{"a":1,"a":2}', 'toYaml', 2)).toMatchObject({ ok: false, error: { code: 'DUPLICATE_KEY' } });
    expect(convert('{"a":1,\n"b":}', 'toYaml', 2)).toMatchObject({ ok: false, error: { line: 2 } });
  });
});

describe('YAML → JSON', () => {
  it('converts with YAML 1.2 rules', () => {
    const r = convert('country: no\nenabled: true\nport: 8080\nwhen: 2024-12-04\nbig: 12345678901234567890\nlist:\n  - a\n  - b\n', 'auto', 2);
    expect(r).toMatchObject({ ok: true, from: 'yaml' });
    if (r.ok !== true) return;
    expect(JSON.parse(r.output.replace('12345678901234567890', '0'))).toEqual({ country: 'no', enabled: true, port: 8080, when: '2024-12-04', big: 0, list: ['a', 'b'] });
    expect(r.output).toContain('"big": 12345678901234567890');
  });
  it('expands anchors, joins several documents into an array, and flags NaN', () => {
    const r = convert('base: &b {x: 1}\ncopy: *b\n---\nn: .nan\n', 'toJson', 2);
    expect(r).toMatchObject({ ok: true, documents: 2, nonFinite: true });
    if (r.ok !== true) return;
    expect(JSON.parse(r.output)).toEqual([{ base: { x: 1 }, copy: { x: 1 } }, { n: null }]);
  });
  it('stops alias bombs and reports bad indentation', () => {
    const bomb = ['a: &a [x, x, x, x, x, x, x, x, x]', 'b: &b [*a, *a, *a, *a, *a, *a, *a, *a, *a]', 'c: &c [*b, *b, *b, *b, *b, *b, *b, *b, *b]', 'd: [*c, *c, *c, *c, *c, *c, *c, *c, *c]'].join('\n');
    expect(convert(bomb, 'toJson', 2)).toMatchObject({ ok: false, error: { code: 'ALIASES' } });
    expect(convert('a:\n  b: 1\n c: 2\n', 'toJson', 2)).toMatchObject({ ok: false, from: 'yaml' });
    expect(convert('a:\n\t- tab', 'toJson', 2)).toMatchObject({ ok: false });
  });
  it('empty input', () => {
    expect(convert('  \n', 'auto', 2)).toEqual({ ok: 'empty' });
    expect(detect('[1, 2')).toBe('yaml');
    expect(detect(' [1, 2]')).toBe('json');
  });
});

describe('deep nesting', () => {
  it('reports a position instead of overflowing the stack', () => {
    expect(convert('['.repeat(5000) + ']'.repeat(5000), 'toYaml', 2)).toMatchObject({ ok: false, from: 'json', error: { line: 1, column: 501 } });
  });
});
