import { describe, expect, it } from 'vitest';
import { site } from '../config/site';
import { locales } from '../i18n/locales';
import { tools } from './registry';
import { alternates, jsonLd, ogImagePath, robotsTxt, sitemapXml, sitePaths } from './seo';

describe('seo', () => {
  it('names share images after the page', () => {
    expect(ogImagePath('en', '/')).toBe('/og/en/index.png');
    expect(ogImagePath('ar', '/image-compress/')).toBe('/og/ar/image-compress.png');
    expect(ogImagePath('zh', '/privacy-policy/')).toBe('/og/zh/privacy-policy.png');
  });

  it('lists every page in every locale in the sitemap, once', () => {
    const xml = sitemapXml();
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(locs).toHaveLength(1 + sitePaths().length * locales.length);
    expect(new Set(locs).size).toBe(locs.length);
    for (const t of tools) for (const l of locales) expect(locs).toContain(`${site.url}/${l}/${t.id}/`);
  });

  it('gives every page its language versions and an x-default', () => {
    expect(alternates('/json-format/').map(([h]) => h)).toEqual(['en', 'hi', 'es', 'ar', 'zh-Hans', 'x-default']);
    expect(alternates('/json-format/').at(-1)![1]).toBe(`${site.url}/en/json-format/`);
    expect(alternates('/').at(-1)![1]).toBe(`${site.url}/`);
  });

  it('points robots.txt at the sitemap and blocks nothing', () => {
    expect(robotsTxt()).toContain(`Sitemap: ${site.url}/sitemap.xml`);
    expect(robotsTxt()).not.toMatch(/Disallow: \//);
  });

  it('serializes structured data so it cannot close its script element', () => {
    expect(jsonLd({ name: '</script><script>alert(1)</script>' })).not.toContain('</script>');
  });
});
