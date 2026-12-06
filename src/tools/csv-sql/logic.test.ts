import { describe, expect, it } from 'vitest';
import { csvToSql, fitDialect, guessType, ident, sqlType, stringLiteral, tableName } from './logic';
import type { Options, Result } from './options';

const base: Options = { dialect: 'postgres', table: 'people', delimiter: 'auto', header: true, create: true, types: true, emptyNull: true, transaction: false, batch: '100' };
const sql = (text: string, o: Partial<Options> = {}) => {
  const r: Result = csvToSql(text, { ...base, ...o });
  if (r.ok !== true) throw new Error('empty');
  return r;
};

describe('guessType', () => {
  const t = (...v: string[]) => guessType(v).type;
  it('picks the narrowest type that fits every value', () => {
    expect(t('1', '-20', '')).toBe('integer');
    expect(t('1', '3000000000')).toBe('bigint');
    expect(t('1', '99999999999999999999')).toBe('decimal');
    expect(t('1.50', '2')).toBe('decimal');
    expect(t('1e3', '2.5')).toBe('float');
    expect(t('true', 'FALSE')).toBe('boolean');
    expect(t('2024-02-29', '1999-12-31')).toBe('date');
    expect(t('2024-02-29 10:00', '2024-03-01T23:59:59.5', '2024-03-02')).toBe('timestamp');
  });
  it('keeps leading zeros, impossible dates and mixed columns as text', () => {
    expect(t('007', '1')).toBe('text');
    expect(t('2023-02-29')).toBe('text');
    expect(t('2024-01-01 25:00')).toBe('text');
    expect(t('1', 'two')).toBe('text');
    expect(t('', '')).toBe('text');
    expect(t('1,5')).toBe('text');
  });
  it('measures precision, scale and length', () => {
    expect(guessType(['-123.4', '5.678'])).toMatchObject({ precision: 6, scale: 3 });
    expect(guessType(['नमस्ते', 'ab'])).toMatchObject({ length: 6, bytes: 18 });
  });
  it('falls back to text when a dialect cannot hold the number exactly', () => {
    const huge = guessType(['1'.repeat(40)]);
    expect(fitDialect('postgres', huge).type).toBe('decimal');
    expect(fitDialect('sqlserver', huge).type).toBe('text');
    expect(fitDialect('mysql', huge).type).toBe('decimal');
    expect(fitDialect('sqlite', guessType(['0.1234567890123456'])).type).toBe('text');
  });
  it('maps types per dialect', () => {
    const g = guessType(['12.5']);
    expect(['postgres', 'mysql', 'sqlite', 'sqlserver'].map((d) => sqlType(d as Options['dialect'], g))).toEqual(['NUMERIC', 'DECIMAL(3, 1)', 'NUMERIC', 'DECIMAL(3, 1)']);
    const long = guessType(['x'.repeat(300)]);
    expect(sqlType('mysql', long)).toBe('TEXT');
    expect(sqlType('mysql', guessType(['x']))).toBe('VARCHAR(255)');
    expect(sqlType('sqlserver', long)).toBe('NVARCHAR(300)');
    expect(sqlType('sqlserver', guessType(['x'.repeat(4001)]))).toBe('NVARCHAR(MAX)');
  });
});

describe('quoting', () => {
  it('quotes identifiers and strings per dialect', () => {
    expect(ident('postgres', 'a "b"')).toBe('"a ""b"""');
    expect(ident('mysql', 'a`b')).toBe('`a``b`');
    expect(ident('sqlserver', 'a]b')).toBe('[a]]b]');
    expect(tableName('postgres', 'sales.orders')).toBe('"sales"."orders"');
    expect(tableName('postgres', 'a..b')).toBe('"a..b"');
    expect(tableName('postgres', '  ')).toBe('"data"');
    expect(stringLiteral('postgres', "O'Brien \\n")).toBe("'O''Brien \\n'");
    expect(stringLiteral('mysql', "O'Brien \\n")).toBe("'O''Brien \\\\n'");
    expect(stringLiteral('sqlserver', '王')).toBe("N'王'");
  });
});

describe('csvToSql', () => {
  const csv = 'id,name,zip,active,joined,score\n1,"O\'Brien, Ana",08001,true,2024-01-05,9.5\n2,राम,,false,,\n';
  it('writes CREATE TABLE and INSERT for PostgreSQL', () => {
    expect(sql(csv).sql).toBe(
      `CREATE TABLE "people" (
  "id" INTEGER,
  "name" TEXT,
  "zip" TEXT,
  "active" BOOLEAN,
  "joined" DATE,
  "score" NUMERIC
);

INSERT INTO "people" ("id", "name", "zip", "active", "joined", "score") VALUES
  (1, 'O''Brien, Ana', '08001', TRUE, '2024-01-05', 9.5),
  (2, 'राम', NULL, FALSE, NULL, NULL);
`,
    );
  });
  it('SQL Server: brackets, N strings, BIT; one row per statement; transaction', () => {
    const r = sql(csv, { dialect: 'sqlserver', batch: '1', transaction: true, create: false });
    expect(r.sql).toBe(
      `BEGIN TRANSACTION;

INSERT INTO [people] ([id], [name], [zip], [active], [joined], [score]) VALUES (1, N'O''Brien, Ana', N'08001', 1, '2024-01-05', 9.5);
INSERT INTO [people] ([id], [name], [zip], [active], [joined], [score]) VALUES (2, N'राम', NULL, 0, NULL, NULL);

COMMIT;
`,
    );
    expect(r.columns.map((c) => c.type)).toEqual(['INTEGER', 'NVARCHAR(12)', 'NVARCHAR(5)', 'BIT', 'DATE', 'DECIMAL(2, 1)']);
  });
  it('every column text, empty strings kept, no header', () => {
    const r = sql('1,a\n2,', { types: false, emptyNull: false, header: false, dialect: 'mysql', create: true });
    expect(r.sql).toBe("CREATE TABLE `people` (\n  `column_1` VARCHAR(255),\n  `column_2` VARCHAR(255)\n);\n\nINSERT INTO `people` (`column_1`, `column_2`) VALUES\n  ('1', 'a'),\n  ('2', '');\n");
  });
  it('MySQL and SQL Server get a space in timestamps', () => {
    expect(sql('t\n2024-01-01T10:00', { dialect: 'mysql', create: false }).sql).toContain("('2024-01-01 10:00')");
    expect(sql('t\n2024-01-01T10:00', { create: false }).sql).toContain("('2024-01-01T10:00')");
  });
  it('splits into batches, pads ragged rows with NULL and warns', () => {
    const rows = Array.from({ length: 250 }, (_, i) => `${i},x`).join('\n');
    expect(sql(`a,b\n${rows}`, { create: false }).sql.match(/INSERT INTO/g)).toHaveLength(3);
    const r = sql('a,b\n1\n2,3,4', { create: false });
    expect(r.sql).toBe('INSERT INTO "people" ("a", "b", "column_3") VALUES\n  (1, NULL, NULL),\n  (2, 3, 4);\n');
    expect(r.warnings).toHaveLength(2);
  });
  it('header only, empty, and 50,000 rows', () => {
    expect(sql('a,b').rows).toBe(0);
    expect(csvToSql(' \n', base)).toEqual({ ok: 'empty' });
    const big = 'id,name\n' + Array.from({ length: 50_000 }, (_, i) => `${i},n${i}`).join('\n');
    expect(sql(big).rows).toBe(50_000);
  });
});

describe('real databases accept the output', () => {
  const csv = 'id,name,zip,active,joined,at,score,big,"we""ird name"\n1,"O\'Brien, Ana\nline2",08001,true,2024-01-05,2024-01-05T10:30:00,9.5,12345678901234567,x\\y\n2,राम 王,,false,,,,,\n';
  const opts = { table: 'my table', transaction: true, batch: '100' } as const;

  it('PostgreSQL (PGlite)', async () => {
    const { PGlite } = await import('@electric-sql/pglite');
    const db = new PGlite();
    await db.exec(sql(csv, { ...opts, dialect: 'postgres' }).sql);
    const rows = (await db.query<Record<string, unknown>>(`select id, name, zip, active, joined::text, at::text, score::text, big::text, "we""ird name" from "my table" order by id`)).rows;
    expect(rows).toEqual([
      { id: 1, name: "O'Brien, Ana\nline2", zip: '08001', active: true, joined: '2024-01-05', at: '2024-01-05 10:30:00', score: '9.5', big: '12345678901234567', 'we"ird name': 'x\\y' },
      { id: 2, name: 'राम 王', zip: null, active: false, joined: null, at: null, score: null, big: null, 'we"ird name': null },
    ]);
    await db.close();
  }, 30_000);

  it('SQLite (node:sqlite)', async () => {
    const { DatabaseSync } = await import('node:sqlite');
    const db = new DatabaseSync(':memory:');
    db.exec(sql(csv, { ...opts, dialect: 'sqlite' }).sql);
    const rows = db.prepare('select id, name, zip, active, joined, at, score, cast(big as text) as big, "we""ird name" from "my table" order by id').all();
    expect(rows.map((r) => ({ ...r }))).toEqual([
      { id: 1, name: "O'Brien, Ana\nline2", zip: '08001', active: 1, joined: '2024-01-05', at: '2024-01-05T10:30:00', score: 9.5, big: '12345678901234567', 'we"ird name': 'x\\y' },
      { id: 2, name: 'राम 王', zip: null, active: 0, joined: null, at: null, score: null, big: null, 'we"ird name': null },
    ]);
    db.close();
  });
});
