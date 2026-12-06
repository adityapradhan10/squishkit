/**
 * Typed access to the generated registry. Everything that lists, counts or links tools reads this,
 * so numbers shown anywhere come from real, routed tools only.
 */
import { registry } from '../generated/registry';
import type { Locale } from '../i18n/locales';
import { shellStrings, type ShellStrings } from './shell-strings';
import { acceptsKind, type Category, type Kind, type ToolManifest, type ToolMetaMessages } from './tool';

export interface RegistryEntry extends ToolManifest {
  readonly names: Readonly<Record<string, Pick<ToolMetaMessages, 'title' | 'short' | 'keywords'>>>;
}

export const tools: readonly RegistryEntry[] = registry;

/** Only `ready` tools count in public numbers. */
export const readyCount = tools.filter((t) => t.status === 'ready').length;

export function getTool(id: string): RegistryEntry {
  const tool = tools.find((t) => t.id === id);
  if (!tool) throw new Error(`Unknown tool "${id}"`);
  return tool;
}

export function toolsIn(category: Category): RegistryEntry[] {
  return tools.filter((t) => t.category === category || t.secondary?.includes(category));
}

export function toolName(tool: RegistryEntry, lang: Locale) {
  // gen.ts guarantees every locale exists.
  return tool.names[lang] ?? tool.names['en']!;
}

export function toolHref(lang: Locale, id: string) {
  return `/${lang}/${id}/`;
}

/** A link to another tool that can open this tool's output. */
export interface SendTarget {
  readonly id: string;
  readonly title: string;
  readonly href: string;
  readonly accepts: readonly Kind[];
}

export function sendTargets(id: string, lang: Locale): SendTarget[] {
  const self = getTool(id);
  const outs = new Set<Kind>(self.outputs);
  const related = new Set(self.related);
  return tools
    .filter((t) => t.id !== id && [...outs].some((k) => acceptsKind(t.accepts, k)))
    // Related tools first, then tools made for this output, then any-file tools (hash, zip…).
    .sort((a, b) => Number(related.has(b.id)) - Number(related.has(a.id)) || Number(a.accepts.includes('*')) - Number(b.accepts.includes('*')))
    .slice(0, 6)
    .map((t) => ({ id: t.id, title: toolName(t, lang).title, href: toolHref(lang, t.id), accepts: t.accepts }));
}

/** Props every tool island receives. Only this tool's messages in this locale are serialized. */
export interface ToolIslandProps<M = unknown> {
  readonly id: string;
  readonly lang: Locale;
  readonly t: M;
  readonly ui: ShellStrings;
  readonly targets: readonly SendTarget[];
}

export function toolIslandProps<M>(id: string, lang: Locale, t: M): ToolIslandProps<M> {
  return { id, lang, t, ui: shellStrings(lang), targets: sendTargets(id, lang) };
}
