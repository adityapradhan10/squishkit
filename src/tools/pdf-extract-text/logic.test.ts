import { describe, expect, it } from 'vitest';
import { documentText, joinParagraphs, pageText, textName, type Item } from './logic';

const it_ = (str: string, x: number, y: number, width: number, height = 10, hasEOL = false): Item => ({ str, x, y, width, height, hasEOL });

describe('pageText', () => {
  it('puts spaces at gaps, breaks lines and paragraphs by position', () => {
    const items = [
      it_('Hello', 0, 700, 25),
      it_('world', 28, 700, 25), // gap of 3 → space
      it_('again', 0, 688, 25), // next line
      it_('New', 0, 650, 15), // 38 below → paragraph
      it_('para', 15, 650, 20), // touching → no space
    ];
    expect(pageText(items)).toBe('Hello world\nagain\n\nNewpara');
  });
  it('trusts pdf.js end-of-line marks and empty EOL items', () => {
    const items = [it_('one', 0, 700, 15, 10, true), it_('two', 20, 700, 15), it_('', 0, 0, 0, 0, true), it_('three', 0, 688, 25)];
    expect(pageText(items)).toBe('one\ntwo\nthree');
  });
  it('spaces right-to-left runs too', () => {
    const items = [it_('مرحبا', 100, 700, 30), it_('بالعالم', 30, 700, 40)];
    expect(pageText(items)).toBe('مرحبا بالعالم');
  });
  it('empty page', () => {
    expect(pageText([])).toBe('');
    expect(pageText([it_('   ', 0, 0, 5)])).toBe('');
  });
});

describe('joinParagraphs', () => {
  it('joins wrapped lines and mends hyphenation', () => {
    expect(joinParagraphs('A long exam-\nple of\nwrapped text.\n\nNext para-\nGraph')).toBe('A long example of wrapped text.\n\nNext para- Graph');
    expect(joinParagraphs('हिंदी पाठ\nजारी है')).toBe('हिंदी पाठ जारी है');
  });
});

describe('documentText', () => {
  const marker = (n: number) => `--- Page ${n} ---`;
  it('joins pages with optional markers, skipping empty pages only without markers', () => {
    expect(documentText(['a\nb', '', 'c'], { paragraphs: false, pageMarkers: false }, marker)).toBe('a\nb\n\nc');
    expect(documentText(['a\nb', '', 'c'], { paragraphs: true, pageMarkers: true }, marker)).toBe('--- Page 1 ---\n\na b\n\n--- Page 2 ---\n\n--- Page 3 ---\n\nc');
  });
  it('names the text file', () => {
    expect(textName('Report.PDF')).toBe('Report.txt');
    expect(textName('.pdf')).toBe('document.txt');
  });
});

describe('right-to-left and repaired glyphs', () => {
  it('reorders Arabic stored glyph by glyph in visual order, from presentation forms', () => {
    // As Chromium writes "مرحبا بالعالم": one presentation-form glyph per item, left to right.
    const glyphs = ['ﻢ', 'ﻟ', 'ﺎ', 'ﻌ', 'ﻟ', 'ﺎ', 'ﺑ', ' ', 'ﺎ', 'ﺒ', 'ﺣ', 'ﺮ', 'ﻣ'];
    let x = 100;
    const items = glyphs.map((g) => {
      const item = it_(g, x, 500, 4, 12);
      x += 4;
      return item;
    });
    expect(pageText(items)).toBe('مرحبا بالعالم');
  });
  it('keeps a left-to-right run inside an Arabic line in its own order', () => {
    // Visual: "PDF 2" on the left, then "ملف المستند" (stored as one logical item) on the right.
    const items = [it_('PDF', 0, 500, 20, 10), it_('2', 24, 500, 6, 10), it_('ملف المستند', 40, 500, 50, 10)];
    expect(pageText(items)).toBe('ملف المستند PDF 2');
  });
  it('Hebrew line with an embedded number', () => {
    const items = [it_('123', 0, 500, 15, 10), it_('שלום', 20, 500, 20, 10)];
    expect(pageText(items)).toBe('שלום 123');
  });
  it('maps CJK radicals and drops unmapped glyphs, but keeps full-width punctuation', () => {
    expect(pageText([it_('这是第⼆⻚，好', 0, 500, 70)])).toBe('这是第二页，好');
    expect(pageText([it_('दु\u0000नया', 0, 500, 30)])).toBe('दुनया');
    expect(pageText([it_('ﬁnal ﬂow', 0, 500, 30)])).toBe('final flow');
  });
});
