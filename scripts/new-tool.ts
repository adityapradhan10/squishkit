/**
 * Scaffolds a tool folder: pnpm new-tool <id> <category> <shell>
 * Creates manifest, logic, ui, i18n (en + other locales copied from en and marked machine), tests.
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { locales } from '../src/i18n/locales.ts';
import { categories } from '../src/lib/tool.ts';

const [id, category, shell = 'text'] = process.argv.slice(2);
if (!id || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw new Error('Usage: pnpm new-tool <kebab-id> <category> [file|text|generator|calculator]');
if (!category || !(categories as readonly string[]).includes(category)) throw new Error(`category must be one of: ${categories.join(', ')}`);
const dir = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'src/tools', id);
if (existsSync(dir)) throw new Error(`${dir} already exists`);
mkdirSync(join(dir, 'i18n'), { recursive: true });
mkdirSync(join(dir, 'fixtures'), { recursive: true });

const w = (f: string, s: string) => writeFileSync(join(dir, f), s);
w('manifest.ts', `import { defineTool } from '../../lib/tool';

export default defineTool({
  id: '${id}',
  category: '${category}',
  shell: '${shell}',
  accepts: [],
  outputs: [],
  related: [],
  status: 'planned',
});
`);
w('logic.ts', `export function run(input: string): string {\n  return input;\n}\n`);
w('logic.test.ts', `import { describe, expect, it } from 'vitest';\nimport { run } from './logic';\n\ndescribe('${id}', () => {\n  it('works', () => {\n    expect(run('a')).toBe('a');\n  });\n});\n`);
w('e2e.spec.ts', `import { expect, test } from '@playwright/test';\n\ntest('${id}: main flow', async ({ page }) => {\n  await page.goto('/en/${id}/');\n  await expect(page.locator('h1')).toBeVisible();\n});\n`);
w('ui.tsx', `import type { ToolIslandProps } from '../../lib/registry';\nimport type { Messages } from './i18n/en';\n\nexport default function Tool({ t }: ToolIslandProps<Messages>) {\n  return <div className="doc step">{t.title}</div>;\n}\n`);
w('i18n/en.ts', `const en = {\n  title: '',\n  short: '',\n  description: '',\n  keywords: '',\n  underTheHood: '',\n} as const;\n\nexport type Messages = import('../../../i18n/types').Widen<typeof en>;\nexport default en;\n`);
for (const l of locales.filter((x) => x !== 'en')) {
  w(`i18n/${l}.ts`, `import type { Messages } from './en';\n\n/** Machine-translated. */\nexport default {\n  title: '',\n  short: '',\n  description: '',\n  keywords: '',\n  underTheHood: '',\n} as const satisfies Messages;\n`);
}
console.log(`Created src/tools/${id}/ (status: planned). Fill in the i18n files, then set status to 'beta' or 'ready'.`);
