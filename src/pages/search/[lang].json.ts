import type { APIRoute } from 'astro';
import { core } from '../../i18n';
import { localePaths, type Locale } from '../../i18n/locales';
import { toolHref, toolName, tools } from '../../lib/registry';
import type { SearchIndex } from '../../lib/search-index';

export function getStaticPaths() {
  return localePaths();
}

export const GET: APIRoute = ({ params }) => {
  const lang = params.lang as Locale;
  const m = core(lang);
  const index: SearchIndex = {
    lang,
    tools: tools.map((t) => {
      const n = toolName(t, lang);
      const en = t.names['en']!;
      return {
        id: t.id,
        title: n.title,
        short: n.short,
        hay: [n.title, n.keywords, lang === 'en' ? '' : `${en.title} ${en.keywords}`, t.id.replace(/-/g, ' ')].join(' ').toLowerCase(),
        category: t.category,
        categoryName: m.categories[t.category].name,
        href: toolHref(lang, t.id),
        accepts: t.accepts,
      };
    }),
  };
  return new Response(JSON.stringify(index), { headers: { 'content-type': 'application/json; charset=utf-8' } });
};
