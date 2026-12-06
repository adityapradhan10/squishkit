import type { Widen } from '../../../i18n/types';

const en = {
  title: 'CSV ⇄ JSON converter',
  short: 'Turn CSV into JSON and JSON into CSV, with nested objects flattened and rebuilt',
  description: 'Convert CSV (or TSV) to a JSON list of objects and JSON back to CSV. Nested objects become address.city columns and can be rebuilt; zip codes and IDs keep their leading zeros.',
  keywords: 'csv to json json to csv converter tsv excel spreadsheet nested flatten unflatten array of objects semicolon delimiter',
  underTheHood: 'papaparse (MIT) reads and writes the CSV, so quoted commas, line breaks inside quotes and doubled quotes are handled; the separator is detected from the first lines. Only text that is plainly a number or true/false becomes one: 007, 1,5 and very long IDs stay text. Formula protection puts an apostrophe before cells starting with = + - @, which spreadsheets would otherwise run.',
  input: 'CSV or JSON',
  placeholder: 'Paste CSV or JSON, or drop a .csv / .json file…',
  direction: 'Convert',
  auto: 'Detect',
  toJson: 'CSV → JSON',
  toCsv: 'JSON → CSV',
  delimiter: 'CSV separator',
  delimiters: { auto: 'Detect', comma: 'Comma ( , )', semicolon: 'Semicolon ( ; )', tab: 'Tab', pipe: 'Pipe ( | )' },
  header: 'First row is column names',
  types: 'Numbers and true/false as JSON values',
  nested: 'Rebuild nested objects from dotted column names',
  safe: 'Protect against spreadsheet formulas',
  empty: 'Paste CSV or JSON to convert it.',
  tooSlow: 'This took too long or ran out of memory. Try a smaller input.',
  badJson: 'this isn’t valid JSON',
  statsJson: '{rows, plural, one {# row} other {# rows}} · {columns, plural, one {# column} other {# columns}} · separator: {delimiter}',
  statsCsv: '{rows, plural, one {# row} other {# rows}} · {columns, plural, one {# column} other {# columns}}',
  warnFields: 'Row {row} has {found, plural, one {# cell} other {# cells}}, but the first row has {expected}.',
  warnQuotes: 'Row {row} has a quote that is never closed, so the rest may have been read as one cell.',
  warnDelimiter: 'No separator found, so each line became one cell. Pick the separator above if that’s wrong.',
} as const;

export type Messages = Widen<typeof en>;
export default en;
