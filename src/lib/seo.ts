/**
 * Search and sharing metadata shared by the layouts, the sitemap and the share-image generator
 * (scripts/og.ts), so a page, its sitemap entry and its preview image always agree.
 */
import { site } from '../config/site';
import { localeMeta, locales, type Locale } from '../i18n/locales';
import { tools, type RegistryEntry } from './registry';
import type { Category } from './tool';

/** Share images are 1200×630 PNGs, the size every major network crops to. */
export const OG_IMAGE = { width: 1200, height: 630, type: 'image/png' } as const;

/** Pages every locale has, as paths after the locale prefix. Tool pages are added from the registry. */
export const STATIC_PATHS = ['/', '/tools/', '/about/', '/privacy-policy/'] as const;

/** Every indexable path after the locale prefix: the static pages, then one per tool. */
export function sitePaths(): string[] {
  return [...STATIC_PATHS, ...tools.map((t) => `/${t.id}/`)];
}

/** The share image of a page: `/og/<lang>/<slug>.png`, where the language home is `index`. */
export function ogImagePath(lang: Locale, path: string): string {
  const slug = path.replace(/^\/+|\/+$/g, '') || 'index';
  return `/og/${lang}/${slug}.png`;
}

export const absolute = (path: string) => `${site.url}${path}`;

/**
 * The language versions of a page, as [hreflang, url] pairs. x-default is the root page for the
 * language home (it sends visitors to their language) and the English page otherwise.
 */
export function alternates(path: string): [string, string][] {
  return [
    ...locales.map((l): [string, string] => [localeMeta[l].tag, absolute(`/${l}${path}`)]),
    ['x-default', absolute(path === '/' ? '/' : `/en${path}`)],
  ];
}

/** Every page in every locale, with its language alternates, for sitemap.xml. */
export function sitemapXml(): string {
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const entry = (loc: string, alts: [string, string][]) =>
    [
      '  <url>',
      `    <loc>${esc(loc)}</loc>`,
      ...alts.map(([hreflang, href]) => `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${esc(href)}"/>`),
      '  </url>',
    ].join('\n');
  const urls: string[] = [];
  for (const path of sitePaths()) {
    for (const l of locales) urls.push(entry(absolute(`/${l}${path}`), alternates(path)));
  }
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    entry(absolute('/'), []),
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}

export function robotsTxt(): string {
  return ['User-agent: *', 'Allow: /', '', `Sitemap: ${absolute('/sitemap.xml')}`, ''].join('\n');
}

/** schema.org's application categories, closest match per tool category. */
const appCategory: Record<Category, string> = {
  images: 'MultimediaApplication',
  pdf: 'UtilitiesApplication',
  developer: 'DeveloperApplication',
  text: 'UtilitiesApplication',
  utilities: 'UtilitiesApplication',
  design: 'DesignApplication',
  media: 'MultimediaApplication',
  data: 'UtilitiesApplication',
  privacy: 'SecurityApplication',
  social: 'CommunicationApplication',
  business: 'BusinessApplication',
  files: 'UtilitiesApplication',
};

interface Crumb {
  readonly name: string;
  readonly path: string;
}

/** A tool page: the tool as a free web application, and where it sits in the site. */
export function toolStructuredData(o: { tool: RegistryEntry; lang: Locale; title: string; description: string; crumbs: readonly Crumb[] }): object[] {
  const path = `/${o.tool.id}/`;
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: o.title,
      description: o.description,
      url: absolute(`/${o.lang}${path}`),
      image: absolute(ogImagePath(o.lang, path)),
      inLanguage: localeMeta[o.lang].tag,
      applicationCategory: appCategory[o.tool.category],
      operatingSystem: 'Any',
      browserRequirements: 'A current web browser with JavaScript',
      isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: o.crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: absolute(c.path) })),
    },
  ];
}

/** The language home: the site itself. */
export function siteStructuredData(lang: Locale, description: string): object[] {
  return [{ '@context': 'https://schema.org', '@type': 'WebSite', name: site.name, url: absolute(`/${lang}/`), inLanguage: localeMeta[lang].tag, description }];
}

/** Structured data, serialized so it can't close its own <script> element. */
export function jsonLd(data: object): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
