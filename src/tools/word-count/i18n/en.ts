import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Word & character counter',
  short: 'Words, characters, sentences and reading time',
  description: 'Count words, characters, sentences, paragraphs and lines, and estimate reading time. Works for every language, including ones without spaces.',
  keywords: 'word count counter character count letters sentences paragraphs reading time essay',
  underTheHood:
    'Counting uses the browser’s Intl.Segmenter, which follows Unicode rules for words, characters and sentences in each language. Reading time assumes 238 words a minute; speaking, 150.',
  input: 'Text',
  placeholder: 'Type or paste text, or drop a .txt file.',
  counts: 'Counts',
  words: 'Words',
  characters: 'Characters',
  charactersNoSpaces: 'Characters without spaces',
  sentences: 'Sentences',
  paragraphs: 'Paragraphs',
  lines: 'Lines',
  reading: 'Reading time',
  speaking: 'Speaking time',
} as const;

export type Messages = Widen<typeof en>;
export default en;
