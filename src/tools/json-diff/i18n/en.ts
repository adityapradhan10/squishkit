import type { Widen } from '../../../i18n/types';

const en = {
  title: 'JSON diff',
  short: 'Compare two JSON documents by meaning: what was added, removed or changed, with paths',
  description: 'Compare two JSON documents and see exactly which values were added, removed or changed, each with its path. Key order and formatting are ignored, list items can be matched by an id, and the result downloads as a JSON Patch.',
  keywords: 'json diff compare json online json compare tool semantic diff api response compare json patch rfc 6902 difference between two json',
  underTheHood: 'Our own structural diff: key order, spacing and number spelling (1.0 = 1, 1e2 = 100) don’t count as changes, and long integers are compared digit for digit. Lists are aligned so one inserted item is one change, and replaced items are paired with the most similar one. The JSON Patch (RFC 6902) turns the original into the changed document; our tests apply it to hundreds of random pairs to check that.',
  original: 'Original JSON',
  changed: 'Changed JSON',
  placeholder: 'Paste JSON, or drop a .json file…',
  matchKey: 'Match list items by field',
  matchKeyHint: 'For lists of objects with an id (like id or sku), so moved items aren’t reported as changes. Leave empty to match by position.',
  empty: 'Paste two JSON documents to compare them.',
  badJson: 'this isn’t valid JSON',
  identical: 'No differences: the two documents mean the same thing.',
  added: '{count, plural, one {# added} other {# added}}',
  removed: '{count, plural, one {# removed} other {# removed}}',
  changedCount: '{count, plural, one {# changed} other {# changed}}',
  kinds: { added: 'Added:', removed: 'Removed:', changed: 'Changed:' },
  to: 'to',
  copyReport: 'Copy report',
  downloadPatch: 'JSON Patch',
  more: '{count, plural, one {# more change} other {# more changes}} not shown; the copied report includes all of them.',
  noPatch: 'Items matched by field can’t be written as a JSON Patch. Clear the field to download one.',
} as const;

export type Messages = Widen<typeof en>;
export default en;
