import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Split PDF',
  short: 'Extract pages or split a PDF into several files',
  description: 'Pick pages from a PDF by clicking thumbnails or typing ranges, then save them as one new PDF, one PDF per page, or files of a set number of pages.',
  keywords: 'split pdf extract pages separate pdf remove pages page range cut pdf into parts',
  underTheHood:
    'pdf.js draws the page thumbnails; pdf-lib copies the chosen pages into new PDFs in a background worker. Pages are not re-rendered, so text stays sharp and selectable.',
  add: 'Add a PDF',
  drop: 'Drop a PDF here',
  run: 'Split PDF',
  mode: 'What to make',
  extract: 'One PDF with the selected pages',
  each: 'Each selected page as its own PDF',
  chunks: 'Files of a set number of pages',
  chunk: 'Pages per file',
  pages: 'Pages',
  pagesHint: 'For example 1-3, 5, 8-. Click thumbnails to pick pages; Shift+click picks a range.',
  selectedCount: '{count, plural, one {# page selected} other {# pages selected}}',
  all: 'Select all',
  none: 'Clear',
  thumbs: {
    page: 'Page {n}',
    loading: 'Loading pages…',
    encrypted: 'This PDF needs a password to open, so its pages can’t be shown.',
    corrupt: 'This PDF couldn’t be read. It may be damaged.',
  },
  rangeErrors: {
    syntax: '“{token}” isn’t a page number or range.',
    range: 'Page {token} doesn’t exist. This PDF has {total} pages.',
  },
  errors: {
    encrypted: 'This PDF needs a password to open. Remove the password first, then try again.',
    corrupt: 'This PDF couldn’t be read. It may be damaged or not really a PDF.',
    empty: 'None of the chosen pages exist in this PDF.',
    noPages: 'Choose at least one page first.',
  },
} as const;

export type Messages = Widen<typeof en>;
export default en;
