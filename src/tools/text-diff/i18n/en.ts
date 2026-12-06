import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Text compare (diff)',
  short: 'See what changed between two texts',
  description: 'Paste two versions of a text to see every added, removed and changed line, word or character. Download the result as a patch.',
  keywords: 'diff compare text difference changes checker side by side patch',
  underTheHood:
    'Differences are found with jsdiff using the Myers algorithm. Changed lines are compared word by word to highlight exactly what moved. A time limit stops very large comparisons before the tab freezes.',
  original: 'Original',
  changed: 'Changed',
  placeholderA: 'Paste the original text, or drop a file.',
  placeholderB: 'Paste the changed text, or drop a second file.',
  exampleA: 'Meeting notes\nWe will ship on Friday.\nBudget: 1200\nOwner: Sam\n',
  exampleB: 'Meeting notes\nWe will ship on Monday.\nBudget: 1200\nOwner: Sam and Priya\nNext review in two weeks.\n',
  differences: 'Differences',
  compareBy: 'Compare by',
  lines: 'Lines',
  words: 'Words',
  chars: 'Characters',
  ignoreWhitespace: 'Ignore spaces at the start and end of lines',
  ignoreCase: 'Ignore upper and lower case',
  empty: 'Add both texts to compare them.',
  identical: 'The texts are identical.',
  unitLines: '{sign}{count, plural, one {# line} other {# lines}}',
  unitWords: '{sign}{count, plural, one {# word} other {# words}}',
  unitChars: '{sign}{count, plural, one {# character} other {# characters}}',
  folded: '{count, plural, one {# unchanged line} other {# unchanged lines}}',
  downloadPatch: 'Download patch',
  srAdded: 'Added: ',
  srRemoved: 'Removed: ',
  tooBig: 'These texts are too different to compare quickly. Try comparing by lines, or smaller parts.',
} as const;

export type Messages = Widen<typeof en>;
export default en;
