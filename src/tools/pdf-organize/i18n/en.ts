import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Organize PDF pages',
  short: 'Reorder, rotate, delete and add blank pages in a PDF',
  description: 'See every page of a PDF and rearrange it: move pages, turn them, remove the ones you don’t need, add blank pages, or reverse the order. Pages are copied as they are, so text stays sharp and selectable.',
  keywords: 'organize pdf reorder pdf pages rotate pdf delete pdf pages remove pages rearrange pdf insert blank page reverse pdf order',
  underTheHood:
    'pdf.js (Apache-2.0) draws the thumbnails; pdf-lib (MIT) builds the new PDF in a background worker by copying pages and setting their rotation, so nothing is re-rendered. A blank page takes the size of the page before it. Bookmarks, form fields and the document title are not carried over.',
  add: 'Add a PDF',
  drop: 'Drop a PDF here',
  run: 'Save PDF',
  loading: 'Loading pages…',
  count: '{count, plural, one {# page} other {# pages}}',
  page: 'Page {n}',
  blank: 'Blank page',
  position: '{n}.',
  turned: '{deg}°',
  rotateAllLeft: 'Rotate all left',
  rotateAllRight: 'Rotate all right',
  reverse: 'Reverse order',
  blankFirst: 'Blank page at start',
  reset: 'Reset',
  rotateLeft: 'Rotate {page} left',
  rotateRight: 'Rotate {page} right',
  delete: 'Delete {page}',
  earlier: 'Move {page} earlier',
  later: 'Move {page} later',
  blankAfter: 'Add a blank page after {page}',
  moved: '{page} moved',
  deleted: '{page} deleted',
  blankAdded: 'Blank page added',
  rotatedAll: 'All pages rotated',
  reversed: 'Order reversed',
  wasReset: 'Back to the original order',
  errors: {
    noPages: 'There are no pages left. Add some back or press Reset.',
    encrypted: 'This PDF needs a password to open. Remove the password first, then try again.',
    corrupt: 'This file couldn’t be read. It may be damaged or not really a PDF.',
  },
} as const;

export type Messages = Widen<typeof en>;
export default en;
