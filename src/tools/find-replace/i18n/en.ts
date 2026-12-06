import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Find & replace',
  short: 'Replace text with several rules, plain or regex',
  description: 'Find and replace text with one or more rules applied in order. Match whole words or case, or use regular expressions with groups.',
  keywords: 'find and replace search replace text regex regular expression bulk replace multiple',
  underTheHood:
    'Rules run in order in a background worker, so a pattern that takes too long is stopped after 3 seconds instead of freezing the page. Regular expressions use JavaScript syntax with Unicode on, and ^ and $ match at each line.',
  input: 'Text',
  placeholder: 'Paste text, or drop a text file.',
  rules: 'Rules',
  find: 'Find',
  findN: 'Rule {n}',
  replace: 'Replace with',
  replaceHint: 'Use $1 or $<name> for groups, $& for the match, \\n for a new line.',
  matchCase: 'Match case',
  wholeWord: 'Whole words',
  regex: 'Regular expression',
  addRule: 'Add a rule',
  removeRule: 'Remove rule {n}',
  count: '{count, plural, =0 {No matches} one {# replacement} other {# replacements}}',
  badPattern: 'Invalid pattern: {message}',
  timeout: 'This pattern took longer than 3 seconds and was stopped. Patterns with nested repeats like (a+)+ can take forever on some text; try a simpler one.',
  empty: 'The result appears here.',
} as const;

export type Messages = Widen<typeof en>;
export default en;
