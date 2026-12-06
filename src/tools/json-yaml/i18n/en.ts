import type { Widen } from '../../../i18n/types';

const en = {
  title: 'JSON ⇄ YAML converter',
  short: 'Turn JSON into YAML and YAML into JSON, with errors pointed to the line',
  description: 'Convert JSON to clean YAML or YAML (including several documents and anchors) to JSON, with mistakes pointed to the exact line and column.',
  keywords: 'json to yaml yaml to json converter yml convert kubernetes docker compose config openapi validate yaml',
  underTheHood: 'Uses yaml (ISC) with YAML 1.2 rules, so yes, no and on stay text instead of turning into true or false, and dates stay text. Numbers keep their exact digits, even ones too long for JavaScript. Anchors are expanded, with a cap so a malicious file can’t blow up. Comments are not carried over to JSON, which has none.',
  input: 'JSON or YAML',
  placeholder: 'Paste JSON or YAML, or drop a .json / .yaml file…',
  direction: 'Convert',
  auto: 'Detect',
  toYaml: 'JSON → YAML',
  toJson: 'YAML → JSON',
  indent: 'Indent',
  spaces2: '2 spaces',
  spaces4: '4 spaces',
  empty: 'Paste JSON or YAML to convert it.',
  tooSlow: 'This took too long or ran out of memory. Try a smaller input.',
  convertedToYaml: 'Valid JSON → YAML',
  convertedToJson: 'Valid YAML → JSON',
  autoHint: 'This looks like JSON but isn’t valid JSON. If it is YAML, choose YAML → JSON.',
  manyDocs: '{count, plural, one {# YAML document} other {# YAML documents (separated by ---), so the JSON is a list with one item per document}}.',
  nonFinite: 'JSON has no infinity or NaN, so those values became null.',
  errors: {
    BAD_INDENT: 'the indentation doesn’t line up with the lines above',
    TAB_AS_INDENT: 'YAML can’t indent with tabs; use spaces',
    DUPLICATE_KEY: 'this key appears twice in the same object',
    MISSING_CHAR: 'a closing bracket, brace or quote is missing',
    UNEXPECTED_TOKEN: 'unexpected character here',
    BAD_DQ_ESCAPE: 'invalid escape in a double-quoted string',
    BLOCK_IN_FLOW: 'block-style lines can’t go inside square or curly brackets',
    MULTILINE_IMPLICIT_KEY: 'a key can’t span several lines (missing a colon?)',
    BAD_ALIAS: 'this alias (*name) points to an anchor that doesn’t exist',
    ALIASES: 'too many aliases to expand; the file may be built to blow up in size',
    SYNTAX: 'this isn’t valid YAML',
    NOT_JSON: 'this isn’t valid JSON',
  },
} as const;

export type Messages = Widen<typeof en>;
export default en;
