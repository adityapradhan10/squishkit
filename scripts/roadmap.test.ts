/**
 * Keeps docs/tools.md (planned tools) consistent with the code: a built tool is not listed as
 * planned, ids don't repeat, and every count in the file matches its rows.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const doc = readFileSync(new URL('../docs/tools.md', import.meta.url), 'utf8');
const built = new Set(readdirSync(new URL('../src/tools/', import.meta.url)));

/** `## Name (n)` sections and the tool ids in their tables. */
const sections = [...doc.matchAll(/^## (.+?) \((\d+)\)\n([\s\S]*?)(?=^## |^---)/gm)].map((m) => ({
  name: m[1]!,
  stated: Number(m[2]),
  ids: [...m[3]!.matchAll(/^\| ([a-z0-9-]+) \|/gm)].map((r) => r[1]!).filter((id) => id !== 'id'),
}));
const planned = sections.flatMap((s) => s.ids);
const notSeparate = [...(doc.split('## Not separate tools')[1] ?? '').split('## Folded')[0]!.matchAll(/^\| ([a-z0-9-]+) \|/gm)].map((r) => r[1]!).filter((id) => id !== 'id');

describe('docs/tools.md', () => {
  it('lists only tools that are not built yet', () => {
    expect(sections.length).toBeGreaterThan(0);
    expect(planned.filter((id) => built.has(id))).toEqual([]);
  });
  it('never repeats an id', () => {
    const all = [...planned, ...notSeparate];
    expect(all.filter((id, i) => all.indexOf(id) !== i)).toEqual([]);
  });
  it('states counts that match its rows', () => {
    for (const s of sections) expect(s.ids.length, s.name).toBe(s.stated);
    const counts = new Map([...doc.matchAll(/^\| ([A-Z][A-Za-z]+) \| (\d+) \|$/gm)].map((m) => [m[1]!, Number(m[2])]));
    for (const s of sections) expect(counts.get(s.name), `Counts table: ${s.name}`).toBe(s.ids.length);
    expect(doc).toContain(`| **Total** | **${planned.length}** |`);
    expect(doc).toMatch(new RegExp(`not built yet\\*\\*, ${planned.length} in all`));
  });
});
