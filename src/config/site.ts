/**
 * The ONLY place the product name, domain and public links are defined.
 * Everything else (layouts, metadata, web manifest, OG images, README generator) imports this.
 */
export const site = {
  name: 'SquishKit',
  domain: 'squishkit.site',
  url: 'https://squishkit.site',
  /** Public source repository. Pages link to it for source, contributing and translations. */
  repoUrl: 'https://github.com/adityapradhan10/squishkit' as string | null,
  /** Handles are not confirmed yet; leave null until they are. */
  social: {
    x: null as string | null,
    github: null as string | null,
  },
} as const;

export type Site = typeof site;
