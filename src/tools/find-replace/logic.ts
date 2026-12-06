/** Find & replace with several rules applied in order. Plain text or regular expressions. */
export interface Rule {
  find: string;
  replace: string;
  regex: boolean;
  matchCase: boolean;
  wholeWord: boolean;
}

export const emptyRule: Rule = { find: '', replace: '', regex: false, matchCase: false, wholeWord: false };

export type RuleResult = { count: number } | { error: string };

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** \n and \t in a regex replacement become a line break and a tab. */
const unescapeReplacement = (s: string) => s.replace(/\\(\\|n|t)/g, (_, c: string) => (c === 'n' ? '\n' : c === 't' ? '\t' : '\\'));

export function buildRegex(rule: Rule): RegExp {
  let source = rule.regex ? rule.find : escapeRegex(rule.find);
  // Unicode-aware word boundaries (\b only knows ASCII letters).
  if (rule.wholeWord) source = `(?<![\\p{L}\\p{N}_])(?:${source})(?![\\p{L}\\p{N}_])`;
  return new RegExp(source, `g${rule.regex ? 'm' : ''}u${rule.matchCase ? '' : 'i'}`);
}

export function applyRules(text: string, rules: readonly Rule[]): { text: string; results: RuleResult[] } {
  const results: RuleResult[] = [];
  let out = text;
  for (const rule of rules) {
    if (rule.find === '') {
      results.push({ count: 0 });
      continue;
    }
    let re: RegExp;
    try {
      re = buildRegex(rule);
    } catch (e) {
      results.push({ error: e instanceof Error ? e.message : String(e) });
      continue;
    }
    const count = out.match(re)?.length ?? 0;
    // Regex replacements expand $1, $<name> and $&; plain ones are inserted as typed.
    out = rule.regex ? out.replace(re, unescapeReplacement(rule.replace)) : out.replace(re, () => rule.replace);
    results.push({ count });
  }
  return { text: out, results };
}
