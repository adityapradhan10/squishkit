import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { AstroPWAIntegration } from '@vite-pwa/astro';
import { defineConfig } from 'astro/config';
import type { AstroIntegration } from 'astro';
import { site } from './src/config/site';
import { en } from './src/i18n/messages/en';
import { cspDirectives } from './src/config/csp';

/** CSP hash of a file that a page inlines verbatim with <script is:inline set:html={...}>. */
const inlineHash = (path: string) => `sha256-${createHash('sha256').update(readFileSync(path, 'utf8')).digest('base64')}` as const;

/**
 * Injects `/[lang]/<id>/` for every generated tool wrapper (see scripts/gen.ts, which every
 * package script runs first). Each wrapper statically imports one tool, so each page loads only
 * that tool's code.
 */
function toolRoutes(): AstroIntegration {
  return {
    name: 'squishkit:tool-routes',
    hooks: {
      'astro:config:setup': ({ injectRoute }) => {
        const dir = fileURLToPath(new URL('./src/generated/routes/', import.meta.url));
        if (!existsSync(dir)) throw new Error('src/generated is missing. Run `pnpm gen` first.');
        for (const file of readdirSync(dir).filter((f) => f.endsWith('.astro'))) {
          const id = file.slice(0, -'.astro'.length);
          injectRoute({ pattern: `/[lang]/${id}`, entrypoint: `./src/generated/routes/${file}` });
        }
      },
    },
  };
}

/**
 * Records which source modules end up in browser bundles (pages and workers), per Vite
 * environment, in node_modules/.cache/squishkit/shipped.json. scripts/check-licenses.ts uses it to
 * check exactly the packages we ship, not build tooling.
 */
const shipped = new Map<string, Set<string>>();
function shippedModules() {
  return {
    name: 'squishkit:shipped-modules',
    apply: 'build' as const,
    generateBundle(this: { environment?: { name: string } }, _options: unknown, bundle: Record<string, { type: string; moduleIds?: readonly string[] }>) {
      const env = this.environment?.name ?? 'worker';
      const ids = shipped.get(env) ?? new Set<string>();
      for (const out of Object.values(bundle)) for (const id of out.moduleIds ?? []) ids.add(id);
      shipped.set(env, ids);
      const dir = fileURLToPath(new URL('./node_modules/.cache/squishkit/', import.meta.url));
      mkdirSync(dir, { recursive: true });
      writeFileSync(`${dir}shipped.json`, JSON.stringify(Object.fromEntries([...shipped].map(([k, v]) => [k, [...v].sort()])), null, 1));
    },
  };
}

/**
 * Offline support with runtime caching only: nothing is precached, so a first visit downloads
 * nothing extra. Pages and assets you open are kept, so those tools then work offline. The service
 * worker is registered from src/scripts/site.ts (no inline script, so the CSP stays hash-only).
 */
const pwa = AstroPWAIntegration({
  strategies: 'generateSW',
  injectRegister: false,
  registerType: 'autoUpdate',
  includeManifestIcons: false,
  includeManifest: false,
  manifest: {
    name: site.name,
    short_name: site.name,
    description: en.meta.description,
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#ffffff',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  },
  generateSW: {
    globPatterns: [],
    navigateFallback: null,
    cleanupOutdatedCaches: true,
    clientsClaim: true,
    skipWaiting: true,
    runtimeCaching: [
      {
        // Pages: every route ends in "/" (trailingSlash: 'always'), optionally with ?in=… from a handoff.
        urlPattern: /\/(?:\?[^#]*)?$/,
        handler: 'NetworkFirst',
        options: { cacheName: 'pages', networkTimeoutSeconds: 4, expiration: { maxEntries: 200 } },
      },
      {
        // Hashed build output, self-hosted fonts and pdf.js data never change at a given URL.
        urlPattern: /\/(?:_astro|fonts|vendor)\//,
        handler: 'CacheFirst',
        options: { cacheName: 'assets', expiration: { maxEntries: 400 } },
      },
      {
        urlPattern: /\/(?:search\/[a-z]+\.json|icons\/|favicon\.svg)/,
        handler: 'StaleWhileRevalidate',
        options: { cacheName: 'misc' },
      },
    ],
  },
});

export default defineConfig({
  site: site.url,
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [react(), toolRoutes(), pwa],
  // Sidebar links carry data-astro-prefetch: the next tool's page is fetched on hover or focus, so switching feels instant.
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  security: {
    csp: {
      algorithm: 'SHA-256',
      directives: [...cspDirectives],
      // The sidebar's pre-paint restore script is inlined in <body>, after Astro has written the CSP meta.
      scriptDirective: { resources: ["'self'", "'wasm-unsafe-eval'"], hashes: [inlineHash('src/scripts/side-restore.js')] },
      // React and react-aria set some styles as attributes during SSR, which hashes can't cover.
      styleDirective: { resources: ["'self'", "'unsafe-inline'"] },
    },
  },
  vite: {
    plugins: [tailwindcss(), shippedModules()],
    worker: { format: 'es', plugins: () => [shippedModules()] },
    build: { assetsInlineLimit: 0 },
  },
});
