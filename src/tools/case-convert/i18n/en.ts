import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Case converter',
  short: 'UPPER, lower, Title, Sentence, camelCase, snake_case and more',
  description: 'Change text to upper case, lower case, title case or sentence case, or turn names into camelCase, PascalCase, snake_case, kebab-case and other code styles.',
  keywords: 'case converter uppercase lowercase title case sentence case capitalize camelcase pascalcase snake case kebab case constant',
  underTheHood:
    'Letters are changed with your browser’s Unicode case rules, so accented letters work (ß becomes SS). Scripts without capital letters, like Hindi, Arabic and Chinese, are left as they are.',
  input: 'Text',
  placeholder: 'Type or paste text, or drop a .txt file.',
  example: 'the quick brown fox jumps over the lazy dog. it was a PDF tool, after all!\nuserAccountId\nXMLHttpRequest',
  style: 'Style',
  styles: {
    upper: 'UPPER CASE',
    lower: 'lower case',
    title: 'Title Case',
    sentence: 'Sentence case',
    swap: 'sWAP cASE',
  },
  proseHint: 'Line breaks, spaces and punctuation are kept.',
  codeHint: 'Each line becomes one name. Spaces and punctuation are removed.',
  empty: 'The converted text appears here.',
} as const;

export type Messages = Widen<typeof en>;
export default en;
