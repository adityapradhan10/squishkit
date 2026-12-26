import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Compare two CSVs',
  short: 'Match rows by a key and find added, removed and changed records',
  description:
    'Compare two CSV files by a shared key column, such as an order ID. See which records and columns were added or removed and which cell values changed, right in your browser.',
  keywords: 'csv diff compare csv files reconcile exports row differences changed cells primary key spreadsheet comparison',
  underTheHood:
    'There must be a header row and a unique, nonblank key in each file. Headers are matched by name after trimming, so row and column order do not matter. Keys and cell values are compared as exact text. Added and removed columns are listed separately; only columns present in both files are used to compare matching rows. Totals cover the whole comparison. Long values and large lists are shortened in the preview.',
  original: 'Original CSV',
  updated: 'Updated CSV',
  placeholder: 'Paste CSV or choose a file…',
  results: 'Comparison results',
  enterBoth: 'Add both CSVs with a header row to compare them.',
  keyColumn: 'Match rows by',
  keyHint: 'Choose a column that uniquely identifies each row in both files.',
  selectKey: 'Choose a key column',
  noCommon: 'These files have no shared column names.',
  failed: 'The comparison could not finish. Try smaller files.',
  cancelled: 'Comparison cancelled.',
  retry: 'Resume comparison',
  added: 'Rows added',
  removed: 'Rows removed',
  changed: 'Rows changed',
  unchanged: 'Rows unchanged',
  columnsAdded: 'Columns added',
  columnsRemoved: 'Columns removed',
  stat: '{label}: {count}',
  before: 'Before:',
  after: 'After:',
  blank: '(empty cell)',
  omitted: '{count} more not shown',
  errors: {
    size: '{file} exceeds the {limit} MB limit.',
    header: '{file} has no header row.',
    blankHeader: '{file} has a blank header in column {column}.',
    duplicateHeader: '{file} repeats a header in column {column}.',
    quotes: '{file} has invalid quoting near line {row}.',
    fieldCount: '{file} has the wrong number of fields on line {row}.',
    blankKey: '{file} has a blank key in data record {row}.',
    duplicateKey: '{file} repeats a key in data record {row}. Choose a unique key or fix the file.',
  },
} as const;

export type Messages = Widen<typeof en>;
export default en;
