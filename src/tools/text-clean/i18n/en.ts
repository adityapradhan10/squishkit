import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Text cleaner',
  short: 'Fix spaces, line breaks, smart quotes and hidden characters',
  description: 'Clean up copied text: remove hidden characters and extra spaces, fix line breaks and blank lines, straighten smart quotes and remove accents.',
  keywords: 'clean text remove extra spaces line breaks blank lines invisible characters zero width smart quotes remove accents whitespace tidy',
  underTheHood:
    'Every rule is a small, documented replacement that runs as you type. Zero-width joiners are never removed, because Hindi, Arabic and emoji need them, and only Latin, Greek and Cyrillic accents are removed.',
  input: 'Text',
  placeholder: 'Paste the text to clean, or drop a .txt file.',
  fix: 'Fix',
  rules: {
    lineEndings: 'Windows and old Mac line endings',
    invisible: 'Hidden characters (zero-width spaces, BOM, soft hyphens, direction marks)',
    spaces: 'No-break and other odd spaces',
    trimLines: 'Spaces at the start and end of lines',
    collapseSpaces: 'Repeated spaces between words',
    quotes: 'Smart quotes, dashes and … to plain ASCII',
    accents: 'Remove accents (é → e)',
    joinLines: 'Join wrapped lines into paragraphs',
  },
  blankLines: 'Blank lines',
  blankKeep: 'Keep',
  blankCollapse: 'At most one in a row',
  blankRemove: 'Remove all',
  changes: 'Changes',
  changed: {
    lineEndings: '{count, plural, one {# line ending changed} other {# line endings changed}}',
    invisible: '{count, plural, one {# hidden character removed} other {# hidden characters removed}}',
    spaces: '{count, plural, one {# odd space replaced} other {# odd spaces replaced}}',
    trimLines: '{count, plural, one {Spaces trimmed at # line start or end} other {Spaces trimmed at # line starts and ends}}',
    collapseSpaces: '{count, plural, one {# run of spaces collapsed} other {# runs of spaces collapsed}}',
    quotes: '{count, plural, one {# quote or dash straightened} other {# quotes and dashes straightened}}',
    accents: '{count, plural, one {# accent removed} other {# accents removed}}',
    joinLines: '{count, plural, one {# line break joined} other {# line breaks joined}}',
    blankLines: '{count, plural, one {# group of blank lines removed} other {# groups of blank lines removed}}',
  },
  nothing: 'Nothing to fix with these settings.',
  empty: 'The cleaned text appears here.',
} as const;

export type Messages = Widen<typeof en>;
export default en;
