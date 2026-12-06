/**
 * ICU-lite message formatting. Supports exactly two forms:
 *   {name}                                   plain substitution
 *   {count, plural, one {# file} other {# files}}   CLDR plural categories via Intl.PluralRules,
 *                                             `=N` exact matches, and `#` for the formatted number.
 * Anything else is a programming error and is reported by scripts/i18n-check.ts.
 */
export type Vars = Readonly<Record<string, string | number>>;

export function formatMessage(tag: string, message: string, vars: Vars = {}): string {
  let out = '';
  let i = 0;
  while (i < message.length) {
    const ch = message[i];
    if (ch !== '{') {
      out += ch;
      i++;
      continue;
    }
    const end = matchingBrace(message, i);
    if (end === -1) {
      out += message.slice(i);
      break;
    }
    out += formatArgument(tag, message.slice(i + 1, end), vars);
    i = end + 1;
  }
  return out;
}

function matchingBrace(s: string, open: number): number {
  let depth = 0;
  for (let i = open; i < s.length; i++) {
    if (s[i] === '{') depth++;
    else if (s[i] === '}' && --depth === 0) return i;
  }
  return -1;
}

function formatArgument(tag: string, body: string, vars: Vars): string {
  const firstComma = body.indexOf(',');
  if (firstComma === -1) {
    const name = body.trim();
    const value = vars[name];
    if (value === undefined) return `{${name}}`;
    return typeof value === 'number' ? new Intl.NumberFormat(tag).format(value) : value;
  }
  const name = body.slice(0, firstComma).trim();
  const rest = body.slice(firstComma + 1);
  const secondComma = rest.indexOf(',');
  const kind = rest.slice(0, secondComma).trim();
  if (kind !== 'plural' || secondComma === -1) return `{${body}}`;
  const raw = vars[name];
  const n = typeof raw === 'number' ? raw : Number(raw);
  const options = parseOptions(rest.slice(secondComma + 1));
  const exact = options.get(`=${n}`);
  const category = new Intl.PluralRules(tag).select(n);
  const chosen = exact ?? options.get(category) ?? options.get('other') ?? '';
  const formatted = new Intl.NumberFormat(tag).format(n);
  // `#` inside the chosen branch is the number; nested {vars} are formatted recursively.
  return formatMessage(tag, chosen.replace(/#/g, formatted), vars);
}

function parseOptions(s: string): Map<string, string> {
  const map = new Map<string, string>();
  let i = 0;
  while (i < s.length) {
    while (i < s.length && /\s/.test(s[i] ?? '')) i++;
    let key = '';
    while (i < s.length && s[i] !== '{' && !/\s/.test(s[i] ?? '')) key += s[i++];
    while (i < s.length && /\s/.test(s[i] ?? '')) i++;
    if (s[i] !== '{') break;
    const end = matchingBrace(s, i);
    if (end === -1) break;
    map.set(key, s.slice(i + 1, end));
    i = end + 1;
  }
  return map;
}
