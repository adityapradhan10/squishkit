import type { Widen } from '../../../i18n/types';
const en = {
  title: 'XML formatter & validator',
  short: 'Indent XML and check for syntax errors',
  description: 'Check whether XML is well formed and indent nested elements without changing mixed text and markup.',
  keywords: 'xml formatter validate indentation pretty print',
  underTheHood:
    'Your browser checks the XML locally. The formatter adds two spaces per level and preserves elements containing text, CDATA or xml:space. It does not validate schemas or process DTDs.',
  placeholder: 'Paste XML or open an XML file.',
  empty: 'Formatted XML will appear here.',
  valid: 'Well-formed XML',
  invalid: 'Malformed XML. Check closing tags, attribute quotes and escaped characters.',
  doctype: 'Documents with a DOCTYPE declaration are unsupported.',
  limit: 'This document is too large or too deeply nested to format here.',
  input: 'XML',
} as const;
export type Messages = Widen<typeof en>;
export default en;
