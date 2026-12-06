/**
 * Case conversion. Prose styles (upper, lower, title, sentence, swap) keep the text as it is and
 * only change letters; code styles (camelCase, snake_case…) rebuild each line from its words.
 * Scripts without case (Devanagari, Arabic, Chinese…) pass through unchanged.
 */
export const styles = ['upper', 'lower', 'title', 'sentence', 'swap', 'camel', 'pascal', 'snake', 'kebab', 'constant', 'dot'] as const;
export type CaseStyle = (typeof styles)[number];

const graphemes = (tag: string) => new Intl.Segmenter(tag, { granularity: 'grapheme' });

/** Uppercases the first grapheme and lowercases the rest. */
function capitalize(word: string, tag: string): string {
  const first = graphemes(tag).segment(word)[Symbol.iterator]().next().value?.segment ?? '';
  return first.toLocaleUpperCase(tag) + word.slice(first.length).toLocaleLowerCase(tag);
}

const hasLower = (s: string) => /\p{Ll}/u.test(s);

/** Words of one line for code styles: split on anything that isn't a letter or digit and on case changes. */
export function splitWords(line: string): string[] {
  const cleaned = line.replace(/(?<=[\p{L}\p{N}])['’](?=\p{L})/gu, '');
  const tokens = cleaned.match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  return tokens.flatMap((t) => t.split(/(?<=[\p{Ll}\p{N}])(?=\p{Lu})|(?<=\p{Lu})(?=\p{Lu}\p{Ll})/u));
}

function joinWords(words: string[], style: CaseStyle, tag: string): string {
  const lower = words.map((w) => w.toLocaleLowerCase(tag));
  switch (style) {
    case 'camel':
      return lower.map((w, i) => (i === 0 ? w : capitalize(w, tag))).join('');
    case 'pascal':
      return lower.map((w) => capitalize(w, tag)).join('');
    case 'snake':
      return lower.join('_');
    case 'kebab':
      return lower.join('-');
    case 'constant':
      return words.map((w) => w.toLocaleUpperCase(tag)).join('_');
    default:
      return lower.join('.');
  }
}

function titleCase(text: string, tag: string): string {
  // Text in all capitals is lowered first; otherwise only first letters change, so NASA, iOS-style
  // names and McDonald keep their inner capitals.
  const shouting = !hasLower(text);
  let out = '';
  for (const s of new Intl.Segmenter(tag, { granularity: 'word' }).segment(text)) {
    if (!s.isWordLike) out += s.segment;
    else if (shouting) out += capitalize(s.segment, tag);
    else {
      const first = graphemes(tag).segment(s.segment)[Symbol.iterator]().next().value?.segment ?? '';
      out += first.toLocaleUpperCase(tag) + s.segment.slice(first.length);
    }
  }
  return out;
}

/**
 * A sentence starts at the beginning, after . ! ? … (and their CJK, Arabic and Devanagari forms)
 * followed by a space, and after a blank line. Done by hand: Intl.Segmenter doesn't break before a
 * lowercase letter, which is exactly the input this style has to fix.
 */
function sentenceCase(text: string, tag: string): string {
  return text
    .toLocaleLowerCase(tag)
    .replace(/(^|[.!?…。！？؟।]\s+|[。！？]|\n\s*\n)([^\p{L}\n]*?)(\p{L})/gu, (_, before: string, gap: string, letter: string) => before + gap + letter.toLocaleUpperCase(tag));
}

function swapCase(text: string, tag: string): string {
  let out = '';
  for (const ch of text) {
    const up = ch.toLocaleUpperCase(tag);
    out += ch === up ? ch.toLocaleLowerCase(tag) : up;
  }
  return out;
}

export function convertCase(text: string, style: CaseStyle, tag = 'en'): string {
  switch (style) {
    case 'upper':
      return text.toLocaleUpperCase(tag);
    case 'lower':
      return text.toLocaleLowerCase(tag);
    case 'title':
      return titleCase(text, tag);
    case 'sentence':
      return sentenceCase(text, tag);
    case 'swap':
      return swapCase(text, tag);
    default:
      // One identifier per line, so a list of names converts in one go.
      return text
        .split(/\r?\n/)
        .map((line) => joinWords(splitWords(line), style, tag))
        .join('\n');
  }
}
