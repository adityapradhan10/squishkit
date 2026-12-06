/**
 * Combines github/gitignore templates (CC0-1.0) into one .gitignore. Duplicate patterns are
 * dropped only when that can't change what is ignored (no "!" re-include in between).
 */
import { catalog } from './catalog';

export interface Options {
  /** Drop patterns already listed by an earlier template. */
  readonly dedupe: boolean;
}

/** Search words people use that aren't in a template's name. */
const ALIASES: Record<string, readonly string[]> = {
  Node: ['javascript', 'js', 'typescript', 'ts', 'npm', 'yarn', 'pnpm', 'react', 'vue', 'next', 'express', 'deno', 'bun'],
  Python: ['py', 'django', 'flask', 'pip', 'jupyter', 'pytorch', 'fastapi'],
  Java: ['jvm', 'spring', 'kotlin'],
  Go: ['golang'],
  VisualStudio: ['c#', 'csharp', '.net', 'dotnet', 'asp.net'],
  VisualStudioCode: ['vscode', 'vs code'],
  JetBrains: ['intellij', 'idea', 'pycharm', 'webstorm', 'android studio', 'rider', 'goland', 'clion'],
  macOS: ['mac', 'osx', 'apple', 'ds_store'],
  Windows: ['win', 'thumbs.db'],
  C: ['clang'],
  'C++': ['cpp', 'cplusplus'],
  Rust: ['cargo'],
  Ruby: ['rails', 'gem'],
  Swift: ['ios', 'xcode'],
  Terraform: ['hcl', 'tf'],
  Dart: ['flutter'],
  Laravel: ['php'],
  Unity: ['game', 'csharp'],
};

/** Templates whose name (or a common alias) contains the query; exact and prefix matches first. */
export function search(query: string): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return catalog.map((t) => t.id);
  const score = (id: string) => {
    const name = id.toLowerCase();
    if (name === q) return 0;
    if (name.startsWith(q)) return 1;
    if (name.includes(q)) return 2;
    if ((ALIASES[id] ?? []).some((a) => a === q)) return 3;
    if ((ALIASES[id] ?? []).some((a) => a.startsWith(q))) return 4;
    return -1;
  };
  return catalog
    .map((t) => [t.id, score(t.id)] as const)
    .filter(([, s]) => s >= 0)
    .sort((a, b) => a[1] - b[1])
    .map(([id]) => id);
}

const isPattern = (line: string) => line.trim() !== '' && !line.trimStart().startsWith('#');

export function combine(ids: readonly string[], templates: Readonly<Record<string, string>>, custom: string, o: Options): { text: string; removed: number } {
  const firstSeen = new Map<string, number>();
  let lastNegation = -1;
  let n = 0;
  let removed = 0;
  const sections: string[] = [];
  const take = (body: string): string => {
    const kept: string[] = [];
    for (const line of body.split('\n')) {
      if (!isPattern(line)) {
        kept.push(line.trimEnd());
        continue;
      }
      const p = line.trim();
      n++;
      const first = firstSeen.get(p);
      if (o.dedupe && first !== undefined && lastNegation < first) {
        removed++;
        continue;
      }
      if (first === undefined) firstSeen.set(p, n);
      if (p.startsWith('!')) lastNegation = n;
      kept.push(line.trimEnd());
    }
    // Collapse the blank lines and dangling headings that removed patterns leave behind.
    return kept.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  };
  for (const id of ids) {
    const body = templates[id];
    if (body === undefined) continue;
    sections.push(`### ${id} ###\n${take(body)}`);
  }
  if (custom.trim()) sections.push(`### Custom ###\n${take(custom)}`);
  return { text: sections.length ? `${sections.join('\n\n')}\n` : '', removed };
}
