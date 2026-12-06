import type { Widen } from '../../../i18n/types';

const en = {
  title: 'JSON formatter & validator',
  short: 'Pretty-print, minify, sort keys and find errors',
  description: 'Format or minify JSON, sort its keys and see exactly where it’s invalid. Numbers are kept exactly as written.',
  keywords: 'json format formatter pretty print beautify minify validate validator lint sort keys',
  underTheHood:
    'The text is parsed with jsonc-parser into a syntax tree and printed back from the original characters, so large numbers and escapes never change. Nothing is evaluated.',
  input: 'JSON',
  placeholder: 'Paste JSON here, drop a .json file, or try an example.',
  mode: 'Output',
  pretty: 'Formatted',
  minify: 'Minify',
  indent: 'Indent',
  spaces2: '2 spaces',
  spaces4: '4 spaces',
  tabs: 'Tabs',
  sortKeys: 'Sort keys A–Z',
  valid: 'Valid JSON',
  empty: 'The formatted JSON will appear here.',
  errors: {
    InvalidSymbol: 'Unexpected character',
    InvalidNumberFormat: 'Invalid number',
    PropertyNameExpected: 'Expected a property name in double quotes',
    ValueExpected: 'Expected a value',
    ColonExpected: 'Expected a colon (:)',
    CommaExpected: 'Expected a comma (,)',
    CloseBraceExpected: 'Expected a closing brace (})',
    CloseBracketExpected: 'Expected a closing bracket (])',
    EndOfFileExpected: 'Unexpected text after the end of the JSON',
    InvalidCommentToken: 'Comments aren’t allowed in JSON',
    UnexpectedEndOfComment: 'Unfinished comment',
    UnexpectedEndOfString: 'Unfinished string (missing a closing quote)',
    UnexpectedEndOfNumber: 'Unfinished number',
    InvalidUnicode: 'Invalid \\u escape',
    InvalidEscapeCharacter: 'Invalid escape character',
    InvalidCharacter: 'Control characters must be escaped inside strings',
    TooDeep: 'Nested more than 500 levels deep; this tool stops there',
  },
} as const;

export type Messages = Widen<typeof en>;
export default en;
