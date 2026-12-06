/**
 * Counts with Intl.Segmenter, so words in Chinese (no spaces), conjuncts in Hindi and emoji with
 * modifiers are counted the way a reader sees them, not by splitting on spaces or code units.
 */
export interface Counts {
  words: number;
  /** User-perceived characters (grapheme clusters). */
  characters: number;
  charactersNoSpaces: number;
  sentences: number;
  paragraphs: number;
  lines: number;
  /** Minutes at 238 words per minute (silent reading). */
  readingMinutes: number;
  /** Minutes at 150 words per minute (speaking). */
  speakingMinutes: number;
}

const segmenters = new Map<string, { word: Intl.Segmenter; grapheme: Intl.Segmenter; sentence: Intl.Segmenter }>();
function seg(tag: string) {
  let s = segmenters.get(tag);
  if (!s) {
    s = {
      word: new Intl.Segmenter(tag, { granularity: 'word' }),
      grapheme: new Intl.Segmenter(tag, { granularity: 'grapheme' }),
      sentence: new Intl.Segmenter(tag, { granularity: 'sentence' }),
    };
    segmenters.set(tag, s);
  }
  return s;
}

export function countText(text: string, tag = 'en'): Counts {
  const s = seg(tag);
  let words = 0;
  for (const w of s.word.segment(text)) if (w.isWordLike) words++;
  let characters = 0;
  let spaces = 0;
  for (const g of s.grapheme.segment(text)) {
    characters++;
    if (/^\s+$/u.test(g.segment)) spaces++;
  }
  let sentences = 0;
  for (const x of s.sentence.segment(text)) if (/[\p{L}\p{N}]/u.test(x.segment)) sentences++;
  const trimmed = text.trim();
  const paragraphs = trimmed ? trimmed.split(/\n\s*\n/).filter((p) => p.trim()).length : 0;
  const lines = text === '' ? 0 : text.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n').length;
  return {
    words,
    characters,
    charactersNoSpaces: characters - spaces,
    sentences,
    paragraphs,
    lines,
    readingMinutes: words / 238,
    speakingMinutes: words / 150,
  };
}
