/**
 * CSV → SQL CREATE TABLE + INSERT. Parsing by papaparse (via src/lib/csv); type guessing, quoting
 * and statements are ours. Values are written as the exact text from the CSV (never through a
 * JavaScript number), so long IDs and decimals keep every digit.
 */
import { columnNames, parseCsv } from '../../lib/csv';
import type { ColumnType, Dialect, Options, Result } from './options';
import { maxOf } from '../../lib/array';

const INT = /^-?(0|[1-9]\d*)$/;
const DEC = /^-?(0|[1-9]\d*)\.\d+$/;
const FLOAT = /^-?(0|[1-9]\d*)(\.\d+)?[eE][+-]?\d+$/;
const BOOL = /^(true|false)$/i;
const DATE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIMESTAMP = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(:(\d{2})(\.\d{1,6})?)?$/;

const INT32 = 2147483647n;
const INT64 = 9223372036854775807n;

function validDate(y: string, m: string, d: string) {
  const year = Number(y);
  const month = Number(m);
  const day = Number(d);
  if (year < 1 || month < 1 || month > 12 || day < 1) return false;
  return day <= new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function isDate(v: string) {
  const m = DATE.exec(v);
  return !!m && validDate(m[1]!, m[2]!, m[3]!);
}

function isTimestamp(v: string) {
  const m = TIMESTAMP.exec(v);
  return !!m && validDate(m[1]!, m[2]!, m[3]!) && Number(m[4]) < 24 && Number(m[5]) < 60 && Number(m[7] ?? 0) < 60;
}

export interface Guess {
  readonly type: ColumnType;
  /** Total and fractional digits, for DECIMAL(p, s). */
  readonly precision: number;
  readonly scale: number;
  /** Longest value in characters (code points), for VARCHAR. */
  readonly length: number;
  /** Longest value in UTF-8 bytes, for MySQL's TEXT limits. */
  readonly bytes: number;
}

const encoder = new TextEncoder();

/** The narrowest type that holds every non-empty value of a column. */
export function guessType(values: readonly string[], detect = true): Guess {
  let int = detect;
  let dec = detect;
  let float = detect;
  let bool = detect;
  let date = detect;
  let ts = detect;
  let any = false;
  let big = 0n;
  let intDigits = 0;
  let scale = 0;
  let length = 0;
  let bytes = 0;
  for (const v of values) {
    const chars = [...v].length;
    if (chars > length) length = chars;
    if (chars * 4 > bytes) bytes = Math.max(bytes, encoder.encode(v).length);
    if (v === '') continue;
    any = true;
    if (!int && !dec && !float && !bool && !date && !ts) continue;
    if (int && INT.test(v)) {
      const n = BigInt(v);
      const abs = n < 0n ? -n : n;
      if (abs > big) big = abs;
    } else int = false;
    const isDec = INT.test(v) || DEC.test(v);
    if (dec && isDec) {
      const [whole = '', frac = ''] = v.replace('-', '').split('.');
      intDigits = Math.max(intDigits, whole.length);
      scale = Math.max(scale, frac.length);
    } else dec = false;
    if (float && !(isDec || FLOAT.test(v))) float = false;
    if (bool && !BOOL.test(v)) bool = false;
    if (date && !isDate(v)) date = false;
    if (ts && !(isTimestamp(v) || isDate(v))) ts = false;
  }
  const g = (type: ColumnType): Guess => ({ type, precision: intDigits + scale, scale, length, bytes });
  if (!any) return g('text');
  if (int) return g(big <= INT32 ? 'integer' : big <= INT64 ? 'bigint' : 'decimal');
  if (dec) return g('decimal');
  if (float) return g('float');
  if (bool) return g('boolean');
  if (date) return g('date');
  if (ts) return g('timestamp');
  return g('text');
}

/**
 * Exact numbers a dialect can't hold become text rather than silently losing digits: MySQL
 * DECIMAL stops at 65 digits (30 after the point), SQL Server at 38, and SQLite stores
 * non-integers as 64-bit floats (15 safe digits) and integers up to 2^63.
 */
export function fitDialect(dialect: Dialect, g: Guess): Guess {
  if (g.type !== 'decimal') return g;
  const fits =
    dialect === 'postgres' ||
    (dialect === 'mysql' && g.precision <= 65 && g.scale <= 30) ||
    (dialect === 'sqlserver' && g.precision <= 38) ||
    (dialect === 'sqlite' && g.precision <= 15);
  return fits ? g : { ...g, type: 'text' };
}

/** The column type written in CREATE TABLE. */
export function sqlType(dialect: Dialect, g: Guess): string {
  const p = Math.max(1, g.precision);
  switch (g.type) {
    case 'integer':
      return 'INTEGER';
    case 'bigint':
      return dialect === 'sqlite' ? 'INTEGER' : 'BIGINT';
    case 'decimal':
      return dialect === 'postgres' || dialect === 'sqlite' ? 'NUMERIC' : `DECIMAL(${p}, ${g.scale})`;
    case 'float':
      return dialect === 'postgres' ? 'DOUBLE PRECISION' : dialect === 'mysql' ? 'DOUBLE' : dialect === 'sqlite' ? 'REAL' : 'FLOAT';
    case 'boolean':
      return dialect === 'sqlserver' ? 'BIT' : dialect === 'sqlite' ? 'INTEGER' : 'BOOLEAN';
    case 'date':
      return dialect === 'sqlite' ? 'TEXT' : 'DATE';
    case 'timestamp':
      return dialect === 'postgres' ? 'TIMESTAMP' : dialect === 'mysql' ? 'DATETIME' : dialect === 'sqlserver' ? 'DATETIME2' : 'TEXT';
    case 'text':
      if (dialect === 'mysql') return g.length <= 255 ? 'VARCHAR(255)' : g.bytes <= 65535 ? 'TEXT' : g.bytes <= 16777215 ? 'MEDIUMTEXT' : 'LONGTEXT';
      if (dialect === 'sqlserver') return g.length <= 4000 ? `NVARCHAR(${Math.max(1, g.length)})` : 'NVARCHAR(MAX)';
      return 'TEXT';
  }
}

/** A quoted identifier; any name works, including spaces, quotes and non-Latin letters. */
export function ident(dialect: Dialect, name: string): string {
  if (dialect === 'mysql') return `\`${name.replaceAll('`', '``')}\``;
  if (dialect === 'sqlserver') return `[${name.replaceAll(']', ']]')}]`;
  return `"${name.replaceAll('"', '""')}"`;
}

/** "sales.orders" → schema and table, each quoted. */
export function tableName(dialect: Dialect, name: string): string {
  const parts = name.split('.').map((p) => p.trim());
  if (parts.some((p) => !p)) return ident(dialect, name.trim() || 'data');
  return parts.map((p) => ident(dialect, p)).join('.');
}

/** A string literal. MySQL also treats backslash as an escape by default, so it is doubled. */
export function stringLiteral(dialect: Dialect, v: string): string {
  let s = v.replaceAll("'", "''");
  if (dialect === 'mysql') s = s.replaceAll('\\', '\\\\');
  return dialect === 'sqlserver' ? `N'${s}'` : `'${s}'`;
}

function literal(dialect: Dialect, type: ColumnType, v: string, emptyNull: boolean): string {
  if (v === '') return type === 'text' && !emptyNull ? stringLiteral(dialect, '') : 'NULL';
  switch (type) {
    case 'integer':
    case 'bigint':
    case 'decimal':
    case 'float':
      return v;
    case 'boolean': {
      const t = v.toLowerCase() === 'true';
      return dialect === 'postgres' || dialect === 'mysql' ? (t ? 'TRUE' : 'FALSE') : t ? '1' : '0';
    }
    case 'date':
      return `'${v}'`;
    case 'timestamp':
      // A T between date and time is ISO 8601, but MySQL and SQL Server read a space everywhere.
      return `'${dialect === 'postgres' || dialect === 'sqlite' ? v : v.replace('T', ' ')}'`;
    default:
      return stringLiteral(dialect, v);
  }
}

const begin: Record<Dialect, string> = { postgres: 'BEGIN;', mysql: 'START TRANSACTION;', sqlite: 'BEGIN TRANSACTION;', sqlserver: 'BEGIN TRANSACTION;' };

export function csvToSql(text: string, o: Options): Result {
  if (!text.trim()) return { ok: 'empty' };
  const { rows, delimiter, warnings, width: firstWidth } = parseCsv(text, o.delimiter, o.header);
  if (!rows.length) return { ok: 'empty' };
  const width = Math.max(firstWidth, maxOf(rows, (r) => r.length));
  const head = o.header ? rows[0]! : [];
  const names = columnNames(Array.from({ length: width }, (_, i) => head[i] ?? ''));
  const body = o.header ? rows.slice(1) : rows;
  const cell = (r: readonly string[], i: number) => r[i] ?? '';
  const guesses = names.map((_, i) => fitDialect(o.dialect, guessType(body.map((r) => cell(r, i)), o.types)));
  const types = guesses.map((g) => sqlType(o.dialect, g));
  const table = tableName(o.dialect, o.table);
  const cols = names.map((n) => ident(o.dialect, n));

  const out: string[] = [];
  if (o.transaction) out.push(begin[o.dialect], '');
  if (o.create) out.push(`CREATE TABLE ${table} (\n${cols.map((c, i) => `  ${c} ${types[i]}`).join(',\n')}\n);`, '');
  // At most 1000 rows per VALUES list: SQL Server's limit.
  const batch = Number(o.batch);
  const insert = `INSERT INTO ${table} (${cols.join(', ')}) VALUES`;
  for (let start = 0; start < body.length; start += batch) {
    const chunk = body.slice(start, start + batch).map((r) => `(${names.map((_, i) => literal(o.dialect, guesses[i]!.type, cell(r, i), o.emptyNull)).join(', ')})`);
    out.push(batch === 1 ? `${insert} ${chunk[0]};` : `${insert}\n  ${chunk.join(',\n  ')};`);
  }
  if (o.transaction) out.push('', 'COMMIT;');
  return {
    ok: true,
    sql: `${out.join('\n')}\n`,
    rows: body.length,
    columns: names.map((name, i) => ({ name, type: types[i]! })),
    delimiter,
    warnings,
  };
}
