import { describe, expect, it } from 'vitest';
import { formatSql } from './format';
import { dialects, readError } from './logic';

const opts = { dialect: 'sql', keywordCase: 'upper', indent: '2' } as const;

describe('formatSql', () => {
  it('formats and upper-cases keywords without touching strings', () => {
    const r = formatSql("select a,b from t where x=1 and name='नमस्ते select'", opts);
    expect(r).toEqual({ ok: true, output: "SELECT\n  a,\n  b\nFROM\n  t\nWHERE\n  x = 1\n  AND name = 'नमस्ते select'\n" });
  });
  it('keeps comments and separates statements', () => {
    const r = formatSql('select 1; -- note\nselect 2', { ...opts, indent: '4' });
    expect(r.ok && r.output).toBe('SELECT\n    1;\n\n-- note\nSELECT\n    2\n');
  });
  it('knows dialect syntax', () => {
    expect(formatSql('select * from t limit 1 offset 2 returning id', { ...opts, dialect: 'postgresql', keywordCase: 'lower' })).toMatchObject({ ok: true });
    expect(formatSql('select top 5 [name] from [dbo].[t]', { ...opts, dialect: 'tsql' })).toMatchObject({ ok: true, output: expect.stringContaining('[dbo].[t]') });
  });
  it('points at the spot it could not read', () => {
    expect(formatSql('SELECT * FROM t WHERE (a = 1', opts)).toMatchObject({ ok: false, line: 1 });
    expect(formatSql('SELECT 1;\nSELECT "abc FROM t', { ...opts, dialect: 'postgresql' })).toEqual({ ok: false, line: 2, column: 8, near: '"abc FROM t' });
  });
  it('lists every supported dialect', async () => {
    const { supportedDialects } = await import('sql-formatter');
    for (const d of Object.keys(dialects)) expect(supportedDialects).toContain(d);
    expect(readError('weird', 'x')).toEqual({ ok: false, line: 1, column: 1, near: 'x' });
  });
});
