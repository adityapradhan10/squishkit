import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Merge PDFs',
  short: 'Join several PDF files into one, in any order',
  description: 'Combine PDF files into a single document. Put them in the order you want; pages are copied as they are, so text stays sharp and selectable.',
  keywords: 'merge pdf combine join pdfs into one append concatenate documents',
  underTheHood:
    'pdf-lib copies the pages of each file into a new PDF in a background worker; page content is not re-rendered. Bookmarks and form fields from the original files are not carried over, and neither are titles or author names.',
  add: 'Add PDFs',
  drop: 'Drop PDF files here',
  run: 'Merge PDFs',
  addMore: 'Add at least one more PDF to merge.',
  orderHint: 'Files are joined from top to bottom. Use the arrows to change the order.',
  errors: {
    encrypted: 'One of the files needs a password to open. Remove the password first, then try again.',
    corrupt: 'One of the files couldn’t be read. It may be damaged or not really a PDF.',
    empty: 'There are no pages to merge.',
  },
} as const;

export type Messages = Widen<typeof en>;
export default en;
