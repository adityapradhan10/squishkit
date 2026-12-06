import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { buildModel, generate, languages, pascal, singular, type Language } from './logic';

const sample = {
  id: 1,
  'first-name': 'Ana',
  type: 'admin',
  score: 1,
  tags: ['a'],
  address: { city: 'Pune', zip: null },
  users: [
    { id: 1, email: 'a@x.org', score: 2.5 },
    { id: 2, root: { x: 1 }, score: 3 },
  ],
  मूल्य: 5,
  empty: [],
  mixed: [1, 'a'],
  self: true,
  '2fa': false,
  nested: [[1, 2], [3]],
  maybe: null,
};
const code = (lang: Language, value: unknown = sample, root = 'Root') => {
  const r = generate(JSON.stringify(value), lang, root);
  if (r.ok !== true) throw new Error(JSON.stringify(r));
  return r.code;
};

describe('shape inference', () => {
  it('merges list items: optional fields, nullable, int + float = float', () => {
    const m = buildModel([{ a: 1, b: 'x' }, { a: 1.5, b: null }, { a: 2 }], 'Row');
    expect(m.list).toBe(true);
    expect(m.decls).toEqual([
      {
        name: 'Row',
        fields: [
          { key: 'a', ty: { base: { k: 'float' }, nullable: false }, optional: false },
          { key: 'b', ty: { base: { k: 'string' }, nullable: true }, optional: true },
        ],
      },
    ]);
  });
  it('reuses one type for identical objects and keeps the root name', () => {
    const m = buildModel({ home: { city: 'a' }, work: { city: 'b' }, root: { x: 1 } }, 'Root');
    expect(m.decls.map((d) => d.name)).toEqual(['Home', 'Root2', 'Root']);
  });
  it('names', () => {
    expect(pascal('first-name')).toBe('FirstName');
    expect(pascal('पता_घर')).toBe('पताघर');
    expect(['categories', 'users', 'boxes', 'status', 'data'].map(singular)).toEqual(['category', 'user', 'box', 'status', 'data']);
  });
  it('errors, empty and deep input', () => {
    expect(generate('{"a": 1,}', 'typescript', 'Root')).toEqual({ ok: false, line: 1, column: 9 });
    expect(generate('  ', 'go', 'Root')).toEqual({ ok: 'empty' });
    const deep = '['.repeat(500) + ']'.repeat(500);
    expect(generate(deep, 'typescript', 'Root').ok).toBe(true);
  });
});

describe('emitters', () => {
  it('TypeScript compiles and the sample type-checks against it', () => {
    const src = `${code('typescript')}\nexport const sample: Root = ${JSON.stringify(sample)};\nexport const list: ItemList = [{ a: 1 }, { a: 2, b: "x" }];\n${code('typescript', [{ a: 1 }, { a: 2, b: 'x' }], 'Item')}`;
    const host = ts.createCompilerHost({});
    const original = host.getSourceFile;
    host.getSourceFile = (name, lang) => (name === 'gen.ts' ? ts.createSourceFile(name, src, lang) : original.call(host, name, lang));
    const program = ts.createProgram(['gen.ts'], { strict: true, noEmit: true, target: ts.ScriptTarget.ES2022, types: [] }, host);
    const problems = ts.getPreEmitDiagnostics(program).map((d) => ts.flattenDiagnosticMessageText(d.messageText, '\n'));
    expect(problems).toEqual([]);
    // A full TypeScript program with lib files: slow, and slower again under coverage (pnpm crap).
  }, 30_000);

  it('Zod schema accepts the sample and rejects a wrong one', async () => {
    const js = ts.transpileModule(code('zod'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText.replace("from 'zod'", `from '${import.meta.resolve('zod')}'`);
    const dir = mkdtempSync(join(tmpdir(), 'zod-'));
    try {
      writeFileSync(join(dir, 'schema.mjs'), js);
      const mod = (await import(pathToFileURL(join(dir, 'schema.mjs')).href)) as Record<string, { safeParse: (v: unknown) => { success: boolean } }>;
      expect(mod.RootSchema!.safeParse(sample).success).toBe(true);
      expect(mod.RootSchema!.safeParse({ ...sample, id: 1.5 }).success).toBe(false);
      expect(mod.RootSchema!.safeParse({ ...sample, users: [{ id: 3, score: 1 }] }).success).toBe(true);
    } finally {
      rmSync(dir, { recursive: true });
    }
  });

  const python = spawnSync('python3', ['-c', 'import sys; print(sys.version_info >= (3, 11))'], { encoding: 'utf8' });
  it.skipIf(python.stdout?.trim() !== 'True')('Python runs (3.11+)', () => {
    const run = spawnSync('python3', ['-I', '-c', `${code('python')}\nprint(sorted(Root.__required_keys__)[:3], sorted(User.__optional_keys__))`], { encoding: 'utf8' });
    expect(run.stderr).toBe('');
    expect(run.stdout.trim()).toBe("['2fa', 'address', 'empty'] ['email', 'root']");
  });

  it('Go: exported, aligned fields with tags, pointers for optional', () => {
    const go = code('go');
    expect(go).toContain('type User struct {\n\tID    int64   `json:"id"`\n\tEmail *string `json:"email,omitempty"`\n\tScore float64 `json:"score"`\n\tRoot  *Root2  `json:"root,omitempty"`\n}');
    expect(go).toContain('\tFirstName string    `json:"first-name"`');
    expect(go).toContain('\tXमूल्य    int64     `json:"मूल्य"`');
    expect(go).toContain('\tX2fa      bool      `json:"2fa"`');
    expect(go).toContain('\tNested    [][]int64 `json:"nested"`');
    expect(code('go', { 'a,b': 1 })).toBe('type Root struct {\n\tAB int64 // JSON key "a,b" can\'t be a struct tag\n}\n');
  });

  it('Rust: snake_case with serde renames, raw identifiers, Option', () => {
    const rs = code('rust');
    expect(rs).toContain('    #[serde(rename = "first-name")]\n    pub first_name: String,');
    expect(rs).toContain('    pub r#type: String,');
    expect(rs).toContain('    #[serde(rename = "self")]\n    pub self_: bool,');
    expect(rs).toContain('    #[serde(rename = "2fa")]\n    pub field_2fa: bool,');
    expect(rs).toContain('    pub email: Option<String>,');
    expect(rs).toContain('    pub मूल्य: i64,');
    expect(code('rust', [1, 2])).toBe('pub type Root = Vec<i64>;\n');
  });

  it('every language handles a primitive root, a list root and non-Latin keys', () => {
    for (const lang of languages) {
      expect(code(lang, 'x')).toMatch(/Root/);
      expect(code(lang, [{ 名前: '王' }], 'Person')).toMatch(/PersonList/);
    }
  });
});

describe('deep nesting', () => {
  it('reports a position instead of overflowing the stack', () => {
    expect(generate('['.repeat(5000) + ']'.repeat(5000), 'typescript', 'Root')).toEqual({ ok: false, line: 1, column: 501 });
  });
});
