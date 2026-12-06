/** SQL formatting options and error reading. The formatter itself runs in the worker. */
export const dialects = {
  sql: 'Standard SQL',
  postgresql: 'PostgreSQL',
  mysql: 'MySQL',
  mariadb: 'MariaDB',
  sqlite: 'SQLite',
  tsql: 'SQL Server (T-SQL)',
  plsql: 'Oracle PL/SQL',
  bigquery: 'BigQuery',
  snowflake: 'Snowflake',
  redshift: 'Redshift',
  duckdb: 'DuckDB',
  clickhouse: 'ClickHouse',
  spark: 'Spark SQL',
  trino: 'Trino / Presto',
  hive: 'Hive',
  db2: 'Db2',
  singlestoredb: 'SingleStore',
  tidb: 'TiDB',
  n1ql: 'Couchbase N1QL',
} as const;
export type Dialect = keyof typeof dialects;
export type KeywordCase = 'preserve' | 'upper' | 'lower';
export type Indent = '2' | '4' | 'tab';

export interface SqlOptions {
  dialect: Dialect;
  keywordCase: KeywordCase;
  indent: Indent;
}

export type SqlResult = { ok: true; output: string } | { ok: false; line: number; column: number; near: string };

/** sql-formatter errors end with "at line N column M"; we show our own text plus the spot. */
export function readError(message: string, input: string): SqlResult {
  const m = /at line (\d+) column (\d+)/.exec(message);
  const line = m ? Number(m[1]) : 1;
  const column = m ? Number(m[2]) : 1;
  const text = input.split(/\r?\n/)[line - 1] ?? '';
  const near = [...text.slice(Math.max(0, column - 1))].slice(0, 24).join('').trim();
  return { ok: false, line, column, near };
}
