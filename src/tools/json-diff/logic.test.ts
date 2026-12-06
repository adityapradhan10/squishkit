import { describe, expect, it } from 'vitest';
import { canonical, diff, formatPath, parseJson, patchText, report, type J, type PatchOp } from './logic';

const parse = (s: string): J => {
  const r = parseJson(s);
  if (r.ok !== true) throw new Error(JSON.stringify(r));
  return r.value;
};
const run = (a: unknown, b: unknown, matchKey = '') => diff(parse(JSON.stringify(a)), parse(JSON.stringify(b)), { matchKey });
const summary = (a: unknown, b: unknown, matchKey = '') => run(a, b, matchKey).changes.map((c) => `${c.kind} ${formatPath(c.path)}`);

/** A small RFC 6902 applier for the tests (add, remove, replace). */
function apply(doc: unknown, ops: readonly PatchOp[]): unknown {
  let root = structuredClone(doc);
  for (const op of ops) {
    const parts = op.path === '' ? [] : op.path.slice(1).split('/').map((p) => p.replaceAll('~1', '/').replaceAll('~0', '~'));
    const value = op.value === undefined ? undefined : JSON.parse(patchText([{ op: 'add', path: '', value: op.value }]))[0].value;
    if (!parts.length) {
      root = value;
      continue;
    }
    let parent = root as Record<string, unknown> | unknown[];
    for (const p of parts.slice(0, -1)) parent = (parent as Record<string, unknown>)[p] as Record<string, unknown>;
    const last = parts.at(-1)!;
    if (Array.isArray(parent)) {
      const i = Number(last);
      if (op.op === 'add') parent.splice(i, 0, value);
      else if (op.op === 'remove') parent.splice(i, 1);
      else parent[i] = value;
    } else if (op.op === 'remove') Reflect.deleteProperty(parent, last);
    else parent[last] = value;
  }
  return root;
}

describe('diff', () => {
  it('ignores key order, formatting and number spelling', () => {
    expect(diff(parse('{"a": 1.0, "b": [1e2, "x"]}'), parse('{"b":[100,"x"],"a":1}'), { matchKey: '' }).changes).toEqual([]);
    expect(summary({ n: 1 }, { n: '1' })).toEqual(['changed $.n']);
  });
  it('compares big integers exactly', () => {
    expect(diff(parse('{"id": 9007199254740993}'), parse('{"id": 9007199254740992}'), { matchKey: '' }).changes).toHaveLength(1);
  });
  it('reports added, removed and changed fields with paths', () => {
    expect(summary({ a: 1, b: { c: 2, 'first name': 'x' }, 名前: 'a' }, { a: 2, b: { 'first name': 'y', d: null }, 名前: 'b' })).toEqual([
      'changed $.a',
      'removed $.b.c',
      'changed $.b["first name"]',
      'added $.b.d',
      'changed $.名前',
    ]);
  });
  it('aligns lists so one insertion is one change', () => {
    expect(summary({ l: [1, 2, 3, 4] }, { l: [0, 1, 2, 3, 4] })).toEqual(['added $.l[0]']);
    expect(summary([{ id: 1, v: 'a' }, { id: 2, v: 'b' }, { id: 3, v: 'c' }], [{ id: 1, v: 'a' }, { id: 3, v: 'C' }])).toEqual(['removed $[1]', 'changed $[1].v']);
  });
  it('matches list items by a key field', () => {
    const a = [{ id: 1, v: 'a' }, { id: 2, v: 'b' }];
    const b = [{ id: 2, v: 'B' }, { id: 3, v: 'c' }];
    const r = run(a, b, 'id');
    expect(r.changes.map((c) => `${c.kind} ${formatPath(c.path)}`)).toEqual(['removed $[id=1]', 'changed $[id=2].v', 'added $[id=3]']);
    expect(r.patch).toBeNull();
    expect(summary([1, 2], [2, 1], 'id')).toEqual(['removed $[0]', 'added $[1]']);
  });
  it('reports type changes and root replacements', () => {
    expect(summary({ a: [1] }, { a: { 0: 1 } })).toEqual(['changed $.a']);
    expect(summary(1, 'x')).toEqual(['changed $']);
  });
  it('writes a text report', () => {
    expect(report(run({ a: 1, b: 2 }, { a: 3, c: [1] }).changes)).toBe('~ $.a: 1 → 3\n- $.b: 2\n+ $.c: [1]\n');
  });
  it('parses errors with positions, and empty input', () => {
    expect(parseJson('{"a": 1,}')).toEqual({ ok: false, line: 1, column: 9 });
    expect(parseJson(' ')).toEqual({ ok: 'empty' });
  });
});

describe('JSON Patch', () => {
  it('escapes ~ and / in pointers and keeps exact numbers', () => {
    const r = run({ 'a/b': 1, 'c~d': 2 }, { 'a/b': 3 });
    expect(patchText(r.patch!)).toBe('[\n  {"op": "replace", "path": "/a~1b", "value": 3},\n  {"op": "remove", "path": "/c~0d"}\n]\n');
    expect(patchText(diff(parse('{"n": 1}'), parse('{"n": 12345678901234567890}'), { matchKey: '' }).patch!)).toContain('"value": 12345678901234567890');
  });

  // Random documents: applying the patch to the original must give the changed document.
  let seed = 7;
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
  const pick = <T,>(xs: T[]) => xs[Math.floor(rand() * xs.length)]!;
  const gen = (depth: number): unknown => {
    const r = rand();
    if (depth > 3 || r < 0.3) return pick([null, true, 1, 2, 'x', 'y', 'नमस्ते']);
    if (r < 0.65) return Array.from({ length: Math.floor(rand() * 5) }, () => gen(depth + 1));
    return Object.fromEntries(Array.from({ length: Math.floor(rand() * 4) }, () => [pick(['a', 'b', 'c', 'd/e', 'f~g']), gen(depth + 1)]));
  };
  const mutate = (v: unknown): unknown => {
    if (rand() < 0.15) return gen(2);
    if (Array.isArray(v)) {
      const out = v.map(mutate).filter(() => rand() > 0.15);
      if (rand() < 0.4) out.splice(Math.floor(rand() * (out.length + 1)), 0, gen(3));
      return out;
    }
    if (v && typeof v === 'object') {
      const out: Record<string, unknown> = {};
      for (const [k, x] of Object.entries(v)) if (rand() > 0.15) out[k] = mutate(x);
      if (rand() < 0.3) out[pick(['a', 'z', 'q/r'])] = gen(3);
      return out;
    }
    return v;
  };
  it('turns the original into the changed document (500 random pairs)', () => {
    for (let i = 0; i < 500; i++) {
      const a = gen(0);
      const b = mutate(a);
      const r = run(a, b);
      const patched = apply(a, r.patch!);
      expect(canonical(parse(JSON.stringify(patched)))).toBe(canonical(parse(JSON.stringify(b))));
      expect(r.changes.length === 0).toBe(canonical(parse(JSON.stringify(a))) === canonical(parse(JSON.stringify(b))));
    }
  });
  it('handles long lists quickly', () => {
    const a = Array.from({ length: 3000 }, (_, i) => ({ id: i, v: i % 7 }));
    const b = a.filter((_, i) => i % 100 !== 0).map((x) => (x.id % 250 === 0 ? { ...x, v: -1 } : x));
    const t = performance.now();
    const r = run(a, b);
    expect(performance.now() - t).toBeLessThan(3000);
    expect(canonical(parse(JSON.stringify(apply(a, r.patch!))))).toBe(canonical(parse(JSON.stringify(b))));
  });
});

describe('deep nesting', () => {
  it('reports a position instead of overflowing the stack', () => {
    expect(parseJson('['.repeat(5000) + ']'.repeat(5000))).toEqual({ ok: false, line: 1, column: 501 });
  });
});
