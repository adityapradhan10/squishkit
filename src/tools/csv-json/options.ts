/** Option types, safe to import on the page (no parser). */
import type { CsvWarning, Delimiter } from '../../lib/csv-options';

export type Direction = 'auto' | 'toJson' | 'toCsv';
export interface Options {
  readonly direction: Direction;
  readonly delimiter: Delimiter;
  /** CSV → JSON: first row names the columns. */
  readonly header: boolean;
  /** CSV → JSON: numbers and true/false become JSON numbers and booleans. */
  readonly types: boolean;
  /** CSV → JSON: "address.city" columns become nested objects. */
  readonly nested: boolean;
  /** JSON → CSV: prefix cells starting with = + - @ so spreadsheets don't run them as formulas. */
  readonly safe: boolean;
}

export type Warning = CsvWarning;

export type Result =
  | { readonly ok: 'empty' }
  | { readonly ok: false; readonly from: 'json'; readonly line: number; readonly column: number; readonly code: 'syntax' }
  | { readonly ok: true; readonly from: 'csv' | 'json'; readonly output: string; readonly rows: number; readonly columns: number; readonly delimiter: string; readonly warnings: readonly Warning[] };
