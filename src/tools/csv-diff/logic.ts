import { parseCsv } from '../../lib/csv';
import { MAX_INPUT_MB } from './limits';

const DETAIL_LIMIT = 50;
const CELL_LIMIT = 12;
const TEXT_LIMIT = 160;

export interface Inputs {
  readonly original: string;
  readonly updated: string;
}

export interface Comparison extends Inputs {
  readonly key: string;
}

type InputSide = keyof Inputs;
type Columns = Map<string, number>;
type Rows = Map<string, string[]>;
type Issue =
  | { code: 'size' | 'header' }
  | { code: 'blankHeader' | 'duplicateHeader'; column: number }
  | { code: 'quotes' | 'fieldCount' | 'blankKey' | 'duplicateKey'; row: number };

interface Sheet {
  columns: Columns;
  rows: string[][];
}

export interface CellChange {
  column: string;
  before: string;
  after: string;
}

interface ChangedRow {
  key: string;
  total: number;
  cells: CellChange[];
}

interface KeyList {
  total: number;
  keys: string[];
}

export interface Differences {
  added: KeyList;
  removed: KeyList;
  changed: { total: number; rows: ChangedRow[] };
  unchanged: number;
  columnsAdded: KeyList;
  columnsRemoved: KeyList;
}

export type Result =
  | { kind: 'problem'; keys: string[]; side: InputSide; issue: Issue }
  | { kind: 'choose'; keys: string[] }
  | { kind: 'diff'; keys: string[]; diff: Differences };

function exceedsSize(text: string): boolean {
  const max = MAX_INPUT_MB * 1_000_000;
  return text.length > max || new TextEncoder().encode(text).byteLength > max;
}

function readColumns(header: string[]): Columns | Issue {
  const map: Columns = new Map();
  for (const [index, raw] of header.entries()) {
    const name = raw.trim();
    if (!name) return { code: 'blankHeader', column: index + 1 };
    if (map.has(name)) return { code: 'duplicateHeader', column: index + 1 };
    map.set(name, index);
  }
  return map;
}

function readSheet(text: string): Sheet | Issue {
  if (exceedsSize(text)) return { code: 'size' };
  const { rows, warnings } = parseCsv(text, 'auto', 'preserveBlankRecords');
  const damaged = warnings.find((warning) => warning.code !== 'delimiter');
  if (damaged) return { code: damaged.code, row: damaged.row };
  const [header] = rows;
  if (!header) return { code: 'header' };
  const columns = readColumns(header);
  if (!(columns instanceof Map)) return columns;
  return { columns, rows: rows.slice(1) };
}

function indexRows(sheet: Sheet, key: string): Rows | Issue {
  const column = sheet.columns.get(key)!;
  const rows: Rows = new Map();
  for (const [index, record] of sheet.rows.entries()) {
    const value = record[column]!;
    if (!value.trim()) return { code: 'blankKey', row: index + 1 };
    if (rows.has(value)) return { code: 'duplicateKey', row: index + 1 };
    rows.set(value, record);
  }
  return rows;
}

function sampleText(value: string): string {
  if (value.length <= TEXT_LIMIT) return value;
  return value.slice(0, TEXT_LIMIT).replace(/[\uD800-\uDBFF]$/u, '') + '…';
}

function onlyIn(source: Iterable<string>, other: { has(key: string): boolean }): KeyList {
  const keys: string[] = [];
  let total = 0;
  for (const key of source) {
    if (other.has(key)) continue;
    total++;
    if (keys.length < DETAIL_LIMIT) keys.push(sampleText(key));
  }
  return { total, keys };
}

interface ColumnMatch {
  readonly name: string;
  readonly before: number;
  readonly after: number;
}

function compareRecord(original: string[], updated: string[], columns: ColumnMatch[]) {
  const cells: CellChange[] = [];
  let total = 0;
  for (const column of columns) {
    const before = original[column.before]!;
    const after = updated[column.after]!;
    if (before === after) continue;
    total++;
    if (cells.length < CELL_LIMIT) {
      cells.push({ column: sampleText(column.name), before: sampleText(before), after: sampleText(after) });
    }
  }
  return { total, cells };
}

function compareRows(original: Rows, updated: Rows, columns: ColumnMatch[]) {
  const changed: ChangedRow[] = [];
  let changedCount = 0;
  let unchanged = 0;
  for (const [key, record] of original) {
    const other = updated.get(key);
    if (!other) continue;
    const change = compareRecord(record, other, columns);
    if (change.total === 0) {
      unchanged++;
    } else {
      changedCount++;
      if (changed.length < DETAIL_LIMIT) changed.push({ key: sampleText(key), ...change });
    }
  }
  return {
    unchanged,
    changed: { total: changedCount, rows: changed },
    added: onlyIn(updated.keys(), original),
    removed: onlyIn(original.keys(), updated),
  };
}

export function compareCsv(input: Comparison): Result {
  const original = readSheet(input.original);
  if ('code' in original) return { kind: 'problem', keys: [], side: 'original', issue: original };
  const updated = readSheet(input.updated);
  if ('code' in updated) return { kind: 'problem', keys: [], side: 'updated', issue: updated };
  const keys = Array.from(original.columns.keys()).filter((name) => updated.columns.has(name));
  if (!keys.includes(input.key)) return { kind: 'choose', keys };
  const before = indexRows(original, input.key);
  if (!(before instanceof Map)) return { kind: 'problem', keys, side: 'original', issue: before };
  const after = indexRows(updated, input.key);
  if (!(after instanceof Map)) return { kind: 'problem', keys, side: 'updated', issue: after };
  const columns = keys.map((name) => ({ name, before: original.columns.get(name)!, after: updated.columns.get(name)! }));
  return {
    kind: 'diff',
    keys,
    diff: {
      ...compareRows(before, after, columns),
      columnsAdded: onlyIn(updated.columns.keys(), original.columns),
      columnsRemoved: onlyIn(original.columns.keys(), updated.columns),
    },
  };
}
