import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Number base converter',
  short: 'Binary, octal, decimal, hex and any base from 2 to 36',
  description: 'Convert whole numbers of any size between binary, octal, decimal, hexadecimal and any base from 2 to 36, with two’s complement for negative numbers.',
  keywords: 'number base converter binary decimal hex hexadecimal octal radix base 36 convert bin to hex dec to bin twos complement',
  underTheHood:
    'Numbers are read as BigInt, so there is no size limit and no rounding. Prefixes like 0x, 0b and 0o are detected, and spaces, underscores and commas between digits are ignored.',
  number: 'Number',
  from: 'Written in',
  auto: 'Detect (0x, 0b, 0o or decimal)',
  binary: 'Binary',
  octal: 'Octal',
  decimal: 'Decimal',
  hex: 'Hexadecimal',
  other: 'Other base',
  fromBase: 'Input base',
  alsoBase: 'Also show base',
  baseN: 'Base {n}',
  group: 'Group digits',
  twos: 'Two’s complement, {bits}-bit ({base})',
  badDigit: 'Character {position} isn’t a digit in this base.',
  badBase: 'The base must be between 2 and 36.',
  empty: 'Type a number to convert it.',
  note: 'Whole numbers only; fractions aren’t converted.',
} as const;

export type Messages = Widen<typeof en>;
export default en;
