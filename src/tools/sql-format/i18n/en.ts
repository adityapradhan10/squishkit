import type { Widen } from '../../../i18n/types';

const en = {
  title: 'SQL formatter',
  short: 'Pretty-print SQL for PostgreSQL, MySQL, SQL Server, SQLite, BigQuery and more',
  description: 'Format messy SQL into readable, consistently indented queries, in the dialect you use: PostgreSQL, MySQL, SQL Server, Oracle, SQLite, BigQuery, Snowflake and more.',
  keywords: 'sql formatter sql beautifier pretty print sql format query postgresql mysql sql server t-sql oracle sqlite bigquery snowflake indent sql',
  underTheHood: 'Uses sql-formatter (MIT) in a background thread. It only changes whitespace and, if you ask, the case of keywords, types and functions; names, strings and comments are left exactly as written. It formats; it does not check that a query is valid or run it.',
  input: 'SQL',
  placeholder: 'Paste SQL, or drop a .sql file…',
  dialect: 'Dialect',
  keywordCase: 'Keywords',
  upper: 'UPPERCASE',
  lower: 'lowercase',
  preserve: 'As written',
  indent: 'Indent',
  spaces2: '2 spaces',
  spaces4: '4 spaces',
  tabs: 'Tabs',
  empty: 'Paste SQL to format it.',
  cantRead: 'can’t read this as {dialect}. Check the quotes and brackets, or pick another dialect',
  near: 'Near:',
  tooSlow: 'This took too long to format. Try a smaller piece of SQL.',
} as const;

export type Messages = Widen<typeof en>;
export default en;
