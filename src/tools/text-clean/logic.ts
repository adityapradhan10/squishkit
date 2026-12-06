/**
 * Text cleanup rules. Each rule reports how many things it changed, so the UI can say what
 * happened. Zero-width joiners (U+200C/U+200D) are never touched: Hindi, Arabic and emoji need them.
 */
export interface CleanOptions {
  lineEndings: boolean;
  invisible: boolean;
  spaces: boolean;
  trimLines: boolean;
  collapseSpaces: boolean;
  quotes: boolean;
  accents: boolean;
  joinLines: boolean;
  blankLines: 'keep' | 'collapse' | 'remove';
}

export const defaultOptions: CleanOptions = {
  lineEndings: true,
  invisible: true,
  spaces: true,
  trimLines: true,
  collapseSpaces: true,
  quotes: false,
  accents: false,
  joinLines: false,
  blankLines: 'collapse',
};

export type Rule = Exclude<keyof CleanOptions, 'blankLines'> | 'blankLines';
export type Counts = Partial<Record<Rule, number>>;

/** Zero-width space, word joiner, BOM, soft hyphen, Mongolian vowel separator, bidi controls. */
const INVISIBLE = /[\u200B\u2060\uFEFF\u00AD\u180E\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;
/** No-break and other fixed-width spaces (not tabs or line breaks). */
const ODD_SPACES = /[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/g;
const QUOTES: Record<string, string> = { '‘': "'", '’': "'", '‚': "'", '‛': "'", '“': '"', '”': '"', '„': '"', '‟': '"', '«': '"', '»': '"', '‹': "'", '›': "'", '–': '-', '—': '-', '…': '...', '′': "'", '″': '"' };

export function cleanText(input: string, o: CleanOptions): { text: string; counts: Counts } {
  const counts: Counts = {};
  let t = input;
  const apply = (rule: Rule, re: RegExp, to: string | ((m: string) => string)) => {
    let n = 0;
    t = t.replace(re, (m) => {
      const r = typeof to === 'string' ? to : to(m);
      if (r !== m) n++;
      return r;
    });
    if (n) counts[rule] = (counts[rule] ?? 0) + n;
  };

  if (o.lineEndings) apply('lineEndings', /\r\n?|\u2028|\u2029|\u0085/g, '\n');
  if (o.invisible) apply('invisible', INVISIBLE, '');
  if (o.spaces) apply('spaces', ODD_SPACES, ' ');
  if (o.quotes) apply('quotes', /[‘’‚‛“”„‟«»‹›–—…′″]/g, (m) => QUOTES[m] ?? m);
  if (o.accents) {
    // Only Latin, Greek and Cyrillic diacritics (U+0300–036F): Devanagari vowel signs are marks too.
    const before = t;
    t = t.normalize('NFD');
    let n = 0;
    t = t.replace(/(\P{M})([̀-ͯ]+)/gu, (_, base: string) => {
      n++;
      return base;
    });
    t = t.normalize('NFC');
    if (n && t !== before) counts.accents = n;
  }
  if (o.trimLines) apply('trimLines', /^[ \t]+|[ \t]+$/gm, '');
  if (o.collapseSpaces) apply('collapseSpaces', /(?<=\S)[ \t]{2,}(?=\S)/g, ' ');
  if (o.joinLines) apply('joinLines', /(?<=[^\n])\n(?=[^\n])/g, ' ');
  if (o.blankLines === 'collapse') apply('blankLines', /\n[ \t]*(?:\n[ \t]*){2,}/g, '\n\n');
  if (o.blankLines === 'remove') apply('blankLines', /\n[ \t]*(?=\n)/g, '');
  if (o.blankLines !== 'keep') {
    const trimmed = t.replace(/^\n+/, '');
    if (trimmed !== t) {
      counts.blankLines = (counts.blankLines ?? 0) + 1;
      t = trimmed;
    }
  }
  return { text: t, counts };
}
