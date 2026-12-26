import { describe, expect, it } from 'vitest';
import { compareCsv } from './logic';

function compare(original: string, updated: string, key = 'id') {
  return compareCsv({ original, updated, key });
}

describe('compareCsv', () => {
  it('matches by header and exact key regardless of row and column order', () => {
    expect(compare('id,name,quantity\n001,Ana,2\n002,王芳,3\n003,ليلى,1', 'quantity,id,name\n1,003,ليلى\n4,001,Ana\n2,004,Sam')).toEqual({
      kind: 'diff',
      keys: ['id', 'name', 'quantity'],
      diff: {
        added: { total: 1, keys: ['004'] },
        removed: { total: 1, keys: ['002'] },
        changed: { total: 1, rows: [{ key: '001', total: 1, cells: [{ column: 'quantity', before: '2', after: '4' }] }] },
        unchanged: 1,
        columnsAdded: { total: 0, keys: [] },
        columnsRemoved: { total: 0, keys: [] },
      },
    });
  });

  it('lists new and missing columns separately while preserving exact text', () => {
    const result = compare('id,balance,obsolete\n001,1.00,x\n1,0,x\n002,4,x', ' id ,balance,replacement\n001,1.0,y\n1,0,y\n002,,y');
    expect(result).toMatchObject({
      kind: 'diff',
      keys: ['id', 'balance'],
      diff: {
        columnsAdded: { total: 1, keys: ['replacement'] },
        columnsRemoved: { total: 1, keys: ['obsolete'] },
        unchanged: 1,
        changed: {
          total: 2,
          rows: [
            { key: '001', cells: [{ before: '1.00', after: '1.0' }] },
            { key: '002', cells: [{ before: '4', after: '' }] },
          ],
        },
      },
    });
  });

  it('reads BOMs, quoted multiline values and different delimiters without losing data', () => {
    const result = compare('\uFEFFid,note\r\n01,"A, B\nC"', 'id\tnote\r\n01\t"A, B\nC"');
    expect(result).toMatchObject({ kind: 'diff', diff: { unchanged: 1, changed: { total: 0 } } });
  });

  it('offers only shared columns, including when neither file has data rows', () => {
    expect(compare('id,name', 'email,id', 'email')).toEqual({ kind: 'choose', keys: ['id'] });
    expect(compare('order', 'product')).toEqual({ kind: 'choose', keys: [] });
    expect(compare('id', 'id\n0001')).toMatchObject({ kind: 'diff', diff: { added: { total: 1, keys: ['0001'] } } });
  });

  it('rejects absent, duplicate and blank headers before finding keys', () => {
    const updated = 'id,name\n1,Ana';
    expect(compare('', updated)).toMatchObject({ kind: 'problem', side: 'original', issue: { code: 'header' } });
    expect(compare('id,name, id ', updated)).toMatchObject({ issue: { code: 'duplicateHeader', column: 3 } });
    expect(compare('id, ,name', updated)).toMatchObject({ issue: { code: 'blankHeader', column: 2 } });
  });

  it('rejects duplicate or missing keys without reporting an incomplete comparison', () => {
    const original = 'id,name\n1,Ana';
    expect(compare(original, 'id,name\n1,Ana\n1,Ben')).toMatchObject({
      kind: 'problem',
      side: 'updated',
      keys: ['id', 'name'],
      issue: { code: 'duplicateKey', row: 2 },
    });
    expect(compare('id,name\n  ,Ana', original)).toMatchObject({
      kind: 'problem',
      side: 'original',
      issue: { code: 'blankKey', row: 1 },
    });
    expect(compare('id,name\n1,Ana\n\n,', original)).toMatchObject({
      kind: 'problem',
      side: 'original',
      issue: { code: 'blankKey', row: 2 },
    });
    expect(compare('id,name\n1,Ana\n 1,Ana', original)).toMatchObject({ diff: { removed: { total: 1, keys: [' 1'] } } });
  });

  it('rejects quoted empty headers and quoted empty keys, ignoring only empty physical lines', () => {
    expect(compare('id\r\n""\r\n001\r\n', 'id\n001')).toMatchObject({
      issue: { code: 'blankKey', row: 1 },
    });
    expect(compare('""\nid\n001', 'id\n001')).toMatchObject({
      issue: { code: 'blankHeader', column: 1 },
    });
    expect(compare('\uFEFFid\r\n\r\n001\r\n\r\n', 'id\n001\n')).toMatchObject({
      diff: { unchanged: 1 },
    });
    expect(compare('id;label\n\n"001";"a\nb"\n\n', 'id,label\n"001","a\nb"')).toMatchObject({
      diff: { unchanged: 1 },
    });
  });

  it('skips lines of only spaces or tabs but keeps records of empty fields', () => {
    expect(compare('id,name\n1,Ana\n   ', 'id,name\n \t\n1,Ana\n')).toMatchObject({ diff: { unchanged: 1 } });
    expect(compare('id\n001\n  ', 'id\n001')).toMatchObject({ diff: { unchanged: 1 } });
    expect(compare('id,name\n1,Ana\n,', 'id,name\n1,Ana')).toMatchObject({ issue: { code: 'blankKey', row: 2 } });
    expect(compare('id\tname\n1\tAna\n\t', 'id\tname\n1\tAna')).toMatchObject({ issue: { code: 'blankKey', row: 2 } });
  });

  it('numbers damaged rows by the line they start on, counting skipped and multiline records', () => {
    const original = 'id,name\n1,Ana';
    expect(compare('id,name\n\n\n1,Ana\n2,"Bo', original)).toMatchObject({ issue: { code: 'quotes', row: 5 } });
    expect(compare('id,name\n\n1,"A\nna"\n\n2,Bo,Extra', original)).toMatchObject({ issue: { code: 'fieldCount', row: 6 } });
    expect(compare('id,name\r\n\r\n1,Ana,Extra', original)).toMatchObject({ issue: { code: 'fieldCount', row: 3 } });
  });

  it('rejects damaged CSV and keeps its source side', () => {
    const original = 'id,name\n1,Ana';
    expect(compare(original, 'id,name\n1,"Ana')).toMatchObject({ kind: 'problem', side: 'updated', issue: { code: 'quotes' } });
    expect(compare('id,name\n1,Ana,Extra', original)).toMatchObject({
      kind: 'problem',
      side: 'original',
      issue: { code: 'fieldCount', row: 2 },
    });
  });

  it('checks actual UTF-8 byte size for large inputs', () => {
    expect(compare('a'.repeat(5_000_001), 'id')).toMatchObject({ issue: { code: 'size' } });
    expect(compare('id', '界'.repeat(1_700_000))).toMatchObject({ side: 'updated', issue: { code: 'size' } });
  });

  it('keeps full totals for large comparisons and bounds displayed details', () => {
    const original = 'id,note\n' + Array.from({ length: 25_000 }, (_, i) => `${i},original`).join('\n');
    const updated = 'id,note\n' + Array.from({ length: 25_000 }, (_, i) => `${i + 100},updated`).join('\n');
    const result = compare(original, updated);
    expect(result.kind).toBe('diff');
    if (result.kind !== 'diff') throw new Error('Expected comparison');
    expect(result.diff.added).toMatchObject({ total: 100 });
    expect(result.diff.removed).toMatchObject({ total: 100 });
    expect(result.diff.changed).toMatchObject({ total: 24_900 });
    expect(result.diff.added.keys).toHaveLength(50);
    expect(result.diff.removed.keys).toHaveLength(50);
    expect(result.diff.changed.rows).toHaveLength(50);
  });

  it('caps changed-cell details and shortens long text without breaking a surrogate pair', () => {
    const header = ['id', ...Array.from({ length: 13 }, (_, i) => `col${i}`)].join(',');
    const original = 'a'.repeat(159) + '🙂' + 'long';
    const input = (value: string) => `${header}\n01,${Array<string>(13).fill(value).join(',')}`;
    const result = compare(input(original), input('b'));
    expect(result.kind).toBe('diff');
    if (result.kind !== 'diff') throw new Error('Expected comparison');
    const firstChanged = result.diff.changed.rows[0]!;
    expect(firstChanged.total).toBe(13);
    expect(firstChanged.cells).toHaveLength(12);
    expect(firstChanged.cells[0]?.before).toBe('a'.repeat(159) + '…');
  });
});
