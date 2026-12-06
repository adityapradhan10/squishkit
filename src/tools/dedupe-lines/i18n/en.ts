import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Remove duplicate lines',
  short: 'Keep each line once, or find the ones that repeat',
  description: 'Remove duplicate lines from a list, ignoring case or spaces if you like. You can also keep only the lines that repeat, or only the ones that appear once, and sort the result.',
  keywords: 'remove duplicate lines dedupe unique lines distinct list sort lines duplicates emails',
  underTheHood: 'Lines are compared exactly, or with case and surrounding spaces ignored. Sorting uses your language’s alphabetical order and puts “item 2” before “item 10”.',
  input: 'Lines',
  placeholder: 'Paste one item per line, or drop a .txt or .csv file.',
  mode: 'Show',
  modeUnique: 'Every line once',
  modeOnce: 'Only lines that appear once',
  modeDupes: 'Only lines that repeat',
  compare: 'Compare',
  ignoreCase: 'Ignore upper and lower case',
  trim: 'Ignore spaces at the start and end',
  dropEmpty: 'Skip blank lines',
  showCounts: 'Show how many times each line appears',
  keep: 'When a line repeats, keep',
  keepFirst: 'The first one',
  keepLast: 'The last one',
  sort: 'Order',
  sortNone: 'As in the input',
  sortAsc: 'A → Z',
  sortDesc: 'Z → A',
  sortCount: 'Most frequent first',
  summary: '{total, plural, one {# line} other {# lines}} → {kept} kept, {removed} removed',
  empty: 'The result appears here.',
} as const;

export type Messages = Widen<typeof en>;
export default en;
