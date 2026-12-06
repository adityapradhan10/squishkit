/**
 * Regex testing with the browser's own engine (so results match JavaScript exactly). Runs in a
 * worker; the page stops it if it takes too long (catastrophic backtracking).
 */
export const flagList = ['g', 'i', 'm', 's', 'u', 'v', 'y'] as const;
export type Flag = (typeof flagList)[number];

export interface Match {
  index: number;
  end: number;
  text: string;
  /** Numbered groups; null when a group didn't take part in the match. */
  groups: (string | null)[];
  named: Record<string, string | null>;
}

export type RegexResult = { ok: true; matches: Match[]; truncated: boolean; groupNames: (string | null)[]; replaced: string | null } | { ok: false; error: string };

/** The name of each capturing group in order (null for unnamed ones), skipping escapes and [classes]. */
export function captureNames(pattern: string): (string | null)[] {
  const out: (string | null)[] = [];
  let inClass = false;
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (c === '\\') {
      i++;
      continue;
    }
    if (inClass) {
      if (c === ']') inClass = false;
      continue;
    }
    if (c === '[') inClass = true;
    else if (c === '(') {
      if (pattern[i + 1] !== '?') out.push(null);
      else {
        const named = /^\(\?<([^>=!][^>]*)>/.exec(pattern.slice(i));
        if (named) out.push(named[1]!);
      }
    }
  }
  return out;
}

export const MAX_MATCHES = 5_000;

/** u and v can't be combined; v (the newer, stricter mode) wins. */
export function normalizeFlags(flags: readonly Flag[]): string {
  const set = new Set(flags);
  if (set.has('u') && set.has('v')) set.delete('u');
  return flagList.filter((f) => set.has(f)).join('');
}

export function runRegex(pattern: string, flags: string, text: string, replacement: string | null): RegexResult {
  let re: RegExp;
  try {
    re = new RegExp(pattern, flags);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message.replace(/^Invalid regular expression: /, '') : String(e) };
  }
  const groupNames = captureNames(pattern);
  const matches: Match[] = [];
  const toMatch = (m: RegExpExecArray): Match => ({
    index: m.index,
    end: m.index + m[0].length,
    text: m[0],
    groups: m.slice(1).map((g) => g ?? null),
    named: Object.fromEntries(Object.entries(m.groups ?? {}).map(([k, v]) => [k, v ?? null])),
  });
  let truncated = false;
  if (re.global) {
    for (const m of text.matchAll(re)) {
      if (matches.length === MAX_MATCHES) {
        truncated = true;
        break;
      }
      matches.push(toMatch(m));
    }
  } else {
    // Without g there is one match at most (a sticky one only at the very start).
    const m = re.exec(text);
    if (m) matches.push(toMatch(m));
  }
  const replaced = replacement === null ? null : text.replace(re, replacement);
  return { ok: true, matches, truncated, groupNames, replaced };
}

/** Text split into plain and matched runs, for highlighting. Zero-length matches are skipped. */
export function segments(text: string, matches: readonly Match[]): { text: string; match: number | null }[] {
  const out: { text: string; match: number | null }[] = [];
  let at = 0;
  matches.forEach((m, i) => {
    if (m.end === m.index || m.index < at) return;
    if (m.index > at) out.push({ text: text.slice(at, m.index), match: null });
    out.push({ text: text.slice(m.index, m.end), match: i });
    at = m.end;
  });
  if (at < text.length) out.push({ text: text.slice(at), match: null });
  return out;
}
