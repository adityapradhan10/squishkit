import type { Widen } from '../../../i18n/types';

const en = {
  title: 'YAML validator & formatter',
  short: 'Check YAML for mistakes and tidy its indentation, keeping comments and anchors',
  description: 'Validate YAML with errors pointed to the line, then re-indent it, sort keys or expand inline lists, keeping comments, anchors and every document. Flags yes/no values that older readers turn into true/false.',
  keywords: 'yaml validator yaml formatter yaml lint beautify yml check kubernetes docker compose github actions indentation sort keys',
  underTheHood: 'Uses yaml (ISC) with YAML 1.2 rules and formats from its document model, so comments, blank lines, anchors, tags and several documents survive; we check every comment is still in the output and warn if one isn’t. Removing quotes keeps any that a YAML 1.1 reader needs, like "yes", "007" or "1:20". Unquoted yes, no, on and off are flagged because PyYAML and other YAML 1.1 readers turn them into booleans.',
  input: 'YAML',
  placeholder: 'Paste YAML, or drop a .yaml / .yml file…',
  indent: 'Indent',
  spaces2: '2 spaces',
  spaces4: '4 spaces',
  lineWidth: 'Wrap long text at',
  never: 'Never',
  chars: '{count} characters',
  indentSeq: 'Indent list items under their key',
  sortKeys: 'Sort keys A–Z',
  block: 'Write inline lists and maps in block style',
  unquote: 'Remove quotes that aren’t needed',
  empty: 'Paste YAML to check and format it.',
  tooSlow: 'This took too long or ran out of memory. Try a smaller input.',
  valid: 'Valid YAML{count, plural, =0 {} =1 {} other { · # documents}}',
  unchanged: 'already formatted',
  moreErrors: '{count, plural, one {# more problem} other {# more problems}} after this one.',
  warnYaml11: 'Line {line}: {value} is text in YAML 1.2, but YAML 1.1 readers (like PyYAML) read it as true/false. Quote it if it’s meant as text.',
  warnComments: 'A comment couldn’t be kept in this position. Compare the output before using it.',
  errors: {
    BAD_INDENT: 'the indentation doesn’t line up with the lines above',
    TAB_AS_INDENT: 'YAML can’t indent with tabs; use spaces',
    DUPLICATE_KEY: 'this key appears twice in the same map',
    MISSING_CHAR: 'a closing bracket, brace or quote is missing',
    UNEXPECTED_TOKEN: 'unexpected character here',
    BAD_DQ_ESCAPE: 'invalid escape in a double-quoted string',
    BLOCK_IN_FLOW: 'block-style lines can’t go inside square or curly brackets',
    MULTILINE_IMPLICIT_KEY: 'a key can’t span several lines (missing a colon?)',
    BLOCK_AS_IMPLICIT_KEY: 'a nested map can’t start on the same line as its key (check the indentation)',
    BAD_ALIAS: 'this alias (*name) points to an anchor that doesn’t exist',
    SYNTAX: 'this isn’t valid YAML',
  },
} as const;

export type Messages = Widen<typeof en>;
export default en;
