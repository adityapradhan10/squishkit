/** Option types, safe to import on the page (no parser). */
import type { CsvWarning, Delimiter } from '../../lib/csv-options';

export const dialects = ['postgres', 'mysql', 'sqlite', 'sqlserver'] as const;
export type Dialect = (typeof dialects)[number];
export const batchSizes = ['1', '100', '1000'] as const;
export type BatchSize = (typeof batchSizes)[number];

export interface Options {
  readonly dialect: Dialect;
  readonly table: string;
  readonly delimiter: Delimiter;
  readonly header: boolean;
  /** Emit CREATE TABLE with column types guessed from the data. */
  readonly create: boolean;
  /** Guess INTEGER, DECIMAL, BOOLEAN, DATE… instead of making every column text. */
  readonly types: boolean;
  /** Empty cells become NULL (always so in non-text columns). */
  readonly emptyNull: boolean;
  readonly transaction: boolean;
  readonly batch: BatchSize;
}

export type ColumnType = 'integer' | 'bigint' | 'decimal' | 'float' | 'boolean' | 'date' | 'timestamp' | 'text';

export type Result =
  | { readonly ok: 'empty' }
  | {
      readonly ok: true;
      readonly sql: string;
      readonly rows: number;
      readonly columns: readonly { readonly name: string; readonly type: string }[];
      readonly delimiter: string;
      readonly warnings: readonly CsvWarning[];
    };
