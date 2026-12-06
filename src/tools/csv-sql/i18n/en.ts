import type { Widen } from '../../../i18n/types';

const en = {
  title: 'CSV to SQL converter',
  short: 'Turn a CSV file into CREATE TABLE and INSERT statements for PostgreSQL, MySQL, SQLite or SQL Server',
  description: 'Turn CSV into SQL: a CREATE TABLE with column types guessed from your data, and INSERT statements in batches, quoted correctly for PostgreSQL, MySQL, SQLite or SQL Server.',
  keywords: 'csv to sql insert statements create table import csv into postgres mysql sqlite sql server generate sql from csv excel to sql',
  underTheHood: 'papaparse (MIT) reads the CSV. Each column gets the narrowest type every value fits: integer, big integer, exact decimal, true/false, date or date-time, else text; 007 stays text. Values are copied digit for digit, never rounded. Names are always quoted so spaces and any language work, and strings escape quotes (and backslashes for MySQL). Our tests run the output in real PostgreSQL and SQLite; MySQL and SQL Server output follows their documentation but is not run by our tests.',
  input: 'CSV',
  placeholder: 'Paste CSV, or drop a .csv file…',
  dialect: 'Database',
  dialects: { postgres: 'PostgreSQL', mysql: 'MySQL / MariaDB', sqlite: 'SQLite', sqlserver: 'SQL Server' },
  table: 'Table name',
  tableHint: 'Use schema.table for a schema.',
  delimiter: 'CSV separator',
  delimiters: { auto: 'Detect', comma: 'Comma ( , )', semicolon: 'Semicolon ( ; )', tab: 'Tab', pipe: 'Pipe ( | )' },
  batch: 'Rows per INSERT',
  batchRows: '{count, plural, one {# row} other {# rows}}',
  header: 'First row is column names',
  create: 'Include CREATE TABLE',
  types: 'Guess column types (otherwise all text)',
  emptyNull: 'Empty cells as NULL',
  transaction: 'Wrap in a transaction',
  empty: 'Paste CSV to turn it into SQL.',
  tooSlow: 'This took too long or ran out of memory. Try a smaller input.',
  stats: '{rows, plural, one {# row} other {# rows}} · {columns, plural, one {# column} other {# columns}} · separator: {delimiter}',
  warnFields: 'Row {row} has {found, plural, one {# cell} other {# cells}}, but the first row has {expected}.',
  warnQuotes: 'Row {row} has a quote that is never closed, so the rest may have been read as one cell.',
  warnDelimiter: 'No separator found, so each line became one cell. Pick the separator above if that’s wrong.',
} as const;

export type Messages = Widen<typeof en>;
export default en;
