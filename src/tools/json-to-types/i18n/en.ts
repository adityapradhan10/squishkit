import type { Widen } from '../../../i18n/types';

const en = {
  title: 'JSON to types',
  short: 'Generate TypeScript, Zod, Go, Rust or Python types from a JSON sample',
  description: 'Paste a JSON sample and get matching type definitions: TypeScript interfaces, a Zod schema, Go structs with json tags, Rust serde structs or Python TypedDicts. Fields missing from some list items become optional.',
  keywords: 'json to typescript json to ts interface json to zod json to go struct json to rust serde json to python typeddict quicktype generate types from json',
  underTheHood: 'Our own generator merges every value in your sample into one shape: a field missing from some list items becomes optional, null makes it nullable, 1 next to 1.5 becomes a decimal, and objects with the same fields share one type. Odd keys keep working: quoted in TypeScript, json tags in Go, serde renames in Rust, the functional TypedDict form in Python. Tests compile the TypeScript, run the Zod schema against the sample and run the Python; Go and Rust output is checked as text only.',
  input: 'JSON',
  placeholder: 'Paste a JSON sample, or drop a .json file…',
  language: 'Language',
  rootName: 'Root type name',
  rootHint: 'Nested types are named after their keys.',
  empty: 'Paste a JSON sample to generate types.',
  badJson: 'this isn’t valid JSON',
  made: '{count, plural, =0 {No object types needed} one {# type} other {# types}}',
  listHint: 'The top level is a list, so the root type describes one item and a …List type is added for the whole list.',
  notes: {
    typescript: 'unknown means the sample had no value to learn from (empty list or only null).',
    zod: 'Needs zod (npm install zod). Works with Zod 3 and 4.',
    go: 'Optional and nullable fields are pointers; mixed lists are any. Add your own package line.',
    rust: 'Needs serde with the derive feature; serde_json::Value is used for mixed or unknown values.',
    python: 'Python 3.11 or later (NotRequired and X | None).',
  },
} as const;

export type Messages = Widen<typeof en>;
export default en;
