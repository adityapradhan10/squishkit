import type { Widen } from '../../../i18n/types';

const en = {
  title: 'PDF to text',
  short: 'Copy all the text out of a PDF, page by page, in any language',
  description: 'Get the text layer of a PDF as plain text you can copy or download. Works with any script, including Hindi, Arabic and Chinese. Optionally mark where pages start and join wrapped lines into paragraphs.',
  keywords: 'pdf to text extract text from pdf copy text from pdf pdf to txt convert pdf text pdf text extractor',
  underTheHood:
    'pdf.js (Apache-2.0) reads each page’s text and its position; we put spaces, line breaks and paragraph breaks where the gaps are. Scanned pages are pictures without a text layer, so they have no text to extract (there is no OCR here). Text that the PDF stores in an unusual order, such as some multi-column layouts, may come out in that order. Some PDFs don’t record which letter a glyph stands for (it happens with Hindi and other complex scripts); those letters can’t be recovered and are left out.',
  add: 'Add PDFs',
  drop: 'Drop PDF files here',
  run: 'Extract text',
  pageMarkers: 'Mark where each page starts',
  paragraphs: 'Join wrapped lines into paragraphs',
  pageMarker: '--- Page {n} ---',
  text: 'Text',
  note: '{pages, plural, one {# page} other {# pages}}',
  notePartial: '{pages, plural, one {# page} other {# pages}}, {empty} without text',
  ocrNote: 'Pages that are scanned images have no text layer, so they come out empty. Recognizing text in pictures (OCR) is not part of this tool.',
  errors: {
    noText: 'No text found. This PDF is probably scanned images; it would need OCR, which this tool doesn’t do.',
    encrypted: 'This PDF needs a password to open. Remove the password first, then try again.',
    corrupt: 'This file couldn’t be read. It may be damaged or not really a PDF.',
  },
} as const;

export type Messages = Widen<typeof en>;
export default en;
