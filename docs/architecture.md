# Architecture

How the project is put together, and why. It describes what is implemented; planned tools are
in `docs/tools.md`, license and browser limits in `docs/risks.md`, hosting in `docs/hosting.md`.

## Goals that drive every decision
1. User data never leaves the device, and that is *enforced*, not promised.
2. Opening one tool downloads only that tool's code.
3. A contributor adds a tool with one command and touches one folder.
4. Everything (nav, search, routes, counts) derives from one registry.

## Stack

| Piece | Version | Why / notes |
|---|---|---|
| Node | 24 LTS | Astro 7 needs ≥ 22.23 |
| pnpm | pinned via `packageManager` + corepack | |
| Astro | 7.4 | Static output, Vite 8, Rust compiler, built-in `security.csp` |
| React + @astrojs/react | 19.3 / 7.1 | Islands for interactive tools; one shared vendor chunk |
| Tailwind | 4.3 via `@tailwindcss/vite` | Tokens as CSS variables in `@theme` |
| TypeScript | **6.0.x** | 7.0 is out, but typescript-eslint 8.74 (`<6.1`) and @astrojs/check (`^5 \|\| ^6`) don't support it yet |
| Headless UI | react-aria-components 1.23 (Apache-2.0) | Built-in RTL, locale-aware keyboard behaviour, best-in-class a11y |
| Fuzzy search | @leeoniya/ufuzzy (MIT) | Tiny; `unicode: true` for Hindi/Arabic/Chinese |
| PWA | @vite-pwa/astro 2.0.5 (@vite-pwa/workbox-build 8) | Runtime caching only, no precache |
| Tests | Vitest 5.1, Playwright 1.65, @axe-core/playwright 4.14 | axe is MPL-2.0, dev-only |
| Lint | ESLint 10 + typescript-eslint 8.74, Prettier 3.10 | |
| Perf | Lighthouse CI (Apache-2.0) | Budgets enforced in CI |

Astro 7 gotchas to remember: `compressHTML` defaults to `'jsx'` (whitespace between inline
elements is dropped — use `{" "}`), the Rust compiler errors on unclosed/invalid nesting,
`src/fetch.ts` is a reserved file name. @vite-pwa's config is edited with magicast, which
crashes on arrow functions: `runtimeCaching.urlPattern` must be a RegExp.

## Repository layout

```
src/
  config/site.ts            # name, domain, repo, socials — the ONLY place
  config/csp.ts             # the CSP directives shared by <meta> and _headers
  tools/<id>/               # one folder per tool (see below)
  shells/                   # FileShell, TextShell, GeneratorShell, CalculatorShell
  components/               # design-system components (React + Astro)
  lib/                      # shared logic: workers RPC, file sniffing, handoff, storage, format
  i18n/                     # locales, core messages, ICU-lite formatter, review-status.json
  layouts/                  # Base, ToolLayout
  pages/                    # / (language picker), 404, search/[lang].json
  pages/[lang]/             # home, [category], about, privacy-policy
  scripts/                  # vanilla page scripts: site (SW, compare slider), sidebar + toolsearch, dropsheet
  styles/                   # tokens.css (every size and colour), global.css (base + shared
                            # components), site.css (app shell, pages); tool styles live in
                            # src/tools/<id>/styles.css
  generated/                # (gitignored) registry + per-tool route wrappers
scripts/
  gen.ts, new-tool.ts       # registry/routes; scaffold a tool folder
  vendor.ts                 # copies pdf.js cmaps/fonts/wasm to public/vendor (gitignored)
  i18n-check.ts, check-css.ts
  scan-dist.ts, check-chunks.ts, check-licenses.ts   # run after every `pnpm build`
  serve.ts                  # static server for dist/ with the real _headers + gzip (e2e, Lighthouse)
  icons.ts, hero-sample.ts  # regenerate PWA icons and the home before/after sample
  readme.ts                 # writes README.md from src/config/site.ts and the registry
  og.ts                     # draws the share images into dist/og/ (headless Chromium)
  *.test.ts                 # tests for the scripts, and for docs/tools.md staying consistent
e2e/                        # fixtures.ts (guard), guard self-tests, crawl, site, a11y, offline
public/_headers             # CSP + security headers for the static host
docs/                       # this folder
```

## Tool folder

```
src/tools/image-compress/
  manifest.ts      defineTool({ id, category, secondary, shell, accepts, outputs,
                                keywords, related, status, needsIsolation? })
  logic.ts         pure functions (unit-tested)
  worker.ts        optional; heavy work + WASM imports live here
  ui.tsx           usually `export default fileTool({ ...shell config })`
  i18n/en.ts       source messages (title, description, option labels, errors, FAQ)
  i18n/{hi,es,ar,zh}.ts   `satisfies ToolMessages<typeof en>`
  logic.test.ts    Vitest
  e2e.spec.ts      Playwright main flow
  fixtures/        small sample files (large ones generated at test time)
```

`manifest.ts` is data only — no imports of heavy code — so the registry stays tiny.
`status` is `'ready' | 'beta' | 'planned'`; only `ready` and `beta` get routes, and only
`ready` counts in public numbers.

## Registry and routes

`scripts/gen.ts` runs before `dev`, `build` and tests:

1. Globs `src/tools/*/manifest.ts`, validates each with a schema (unique id, known category,
   `accepts` well-formed, `en` messages present, `related` ids exist).
2. Writes `src/generated/registry.ts` — manifest data + per-locale titles/keywords for search.
3. Writes `src/generated/routes/<id>.astro` — a 10-line wrapper that **statically** imports
   that tool's `ui.tsx` and renders it inside `ToolLayout` with `client:load`.
4. An Astro integration calls `injectRoute({ pattern: '/[lang]/<id>/', entrypoint })` for each.

Why wrappers instead of one `[tool].astro`: Astro cannot hydrate a component chosen at runtime.
A static import per route lets Vite code-split per tool and still server-render the tool shell
(good LCP, crawlable text). `scripts/check-chunks.ts` fails the build if any tool page loads another
tool's code or a library marker it shouldn't (e.g. a codec on a non-image page), and enforces
gzip budgets: home 90 kB, other pages 90 kB, tool pages 150 kB of JS.

Derived from the registry: the landing page summary, the sidebar and its search index
(`/search/<lang>.json`, lazy-loaded), drop-a-file matcher, `hreflang` and every number shown
anywhere, including the tool list in `README.md` (`pnpm readme`; CI fails if it is out of date).

## Search and sharing
`src/lib/seo.ts` is the single source for what search engines and social networks see:
- Every page has a title, a description, a canonical URL, `hreflang` links to its other languages
  (x-default: the root page for the language home, the English page otherwise) and Open Graph and
  Twitter card tags. The 404 page is `noindex` and has none of these.
- `sitemap.xml` (every page in every language, with its alternates) and `robots.txt` are built
  from the registry, so a new tool is listed without any extra step.
- Structured data (JSON-LD): `WebSite` on each language home; `WebApplication` (free, runs in any
  browser) and a `BreadcrumbList` on each tool page. No ratings or reviews, since we have none.
- Share images: `scripts/og.ts` runs after `astro build` and draws one 1200×630 PNG per page and
  language into `dist/og/<lang>/<page>.png`, in the site's own fonts and colours. Chromium draws
  them so Arabic, Devanagari and Chinese are shaped correctly. Long descriptions shrink to fit,
  then fall back to their first sentence; the script reports any card it had to cut.
- `e2e/seo.spec.ts` checks every built page has its image (a real 1200×630 PNG) and that the
  sitemap lists exactly the indexable pages.

## Shells

| Shell | Flow | Examples |
|---|---|---|
| `FileShell` | drop / pick / paste / handoff → options → run (worker, progress, cancel) → preview or before/after → download / zip all / send to another tool | compress, convert, merge PDF |
| `TextShell` | input editor ↔ output editor, live or on-demand, error with position, copy/download/send | JSON format, diff, case convert |
| `GeneratorShell` | options → generate N → copy / regenerate / export | UUID, password, lorem |
| `CalculatorShell` | typed inputs (with `Intl` units) → results + explanation, URL-state for sharing | margin, loan, BMI |

Every shell lays a tool out as a **workspace** (`src/components/Workspace.tsx`): the work in the
main column (the image or a tool's `stage` such as the crop box, the text, the result) and a panel
beside it with the settings and, for file tools, the files list and the action button. The panel
starts at the top of the page beside the title and is sticky, so the options and the action are
always in view; below a 52rem main area it follows the work, with the action pinned to the bottom
of the screen. Heavy file work (compress, resize, crop, rotate, PDF text) runs only when the
action button (or Ctrl/⌘ Enter) is pressed, and changed options mark the results as out of date;
light work (text tools, metadata viewing and stripping: `auto` in `FileShell`) updates live.
Dashboard pages have no footer; the sidebar carries the "machine-translated" link.

Shells own: file validation (size, type via magic bytes), error states, empty states,
progress, cancel, keyboard shortcuts, i18n plumbing and analytics-free "recent/favorite"
updates. Tools supply config + logic.

## Workers and WASM
- Tiny typed RPC over `postMessage` (no dependency): `call(method, args, { onProgress, signal })`.
  `signal.abort()` terminates the worker; the shell recreates it lazily.
- Workers created with `new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })`.
  Errors cross the boundary as `WorkerError` keeping the original `name`, plus a string `code`
  and flat `detail` (numbers/strings) when the error has them; UIs map `name` + `code` to
  translated messages and never parse message text.
- Vite bundles every worker entry separately, so a library imported by two workers ships twice.
  Tools that share a heavy library share one worker: all PDF tools call `src/lib/pdf/worker.ts`
  (pdf-lib once). Do the same for the next family that shares a large dependency.
- Cancelling one call terminates the worker; other calls in flight are re-sent to a fresh one.
- WASM is imported **inside the worker** only (jSquash codecs, pdf-lib). `src/lib/image/formats.ts`
  holds codec-free helpers so page bundles never pull a codec in.
- pdf.js (thumbnails) runs on the main thread with its own worker; its cmaps, standard fonts and
  wasm are self-hosted under `/vendor/pdfjs/`. pdf.js 6 has no `eval` path, so no
  `isEvalSupported` switch is needed.
- Large inputs are streamed where the format allows (hashing, ZIP, CSV); otherwise a clear
  size warning is shown before starting (memory budget per tool in the manifest).
- Tools needing `SharedArrayBuffer` set `needsIsolation: true`; only those routes get
  COOP/COEP headers (see `docs/hosting.md`).

## Cross-tool features
- **Handoff ("send to…")**: output blob → IndexedDB store `handoff` with a random key and
  10-minute expiry → navigate to `/{lang}/<target>/?in=<key>`. Target consumes and deletes it.
  Safari's private browsing refuses Blobs in IndexedDB, so if storing the Blob fails the file's
  bytes are stored instead and turned back into a file on arrival. Targets offered = registry tools whose `accepts` match the output type.
- **Drop or paste anywhere**: a small vanilla script on every page listens for drag/drop and
  paste, sniffs magic bytes (first 64 bytes), and opens a sheet of matching tools.
- **Favorites / recents**: localStorage, try/catch, capped lists. The sidebar shows
  "Previously used" (the last 5 tools, not the current one) and a collapsible "Favorites" group,
  updated at once when a tool is starred.
- **Pages**: the landing page (`/{lang}/`), about and privacy are plain pages. The dashboard is
  `/{lang}/tools/` plus every tool page: a header, the sidebar with every tool, and a main area.
  There are no category pages; a category link is `/{lang}/tools/#<category>`, which opens that
  sidebar group.
- **Switching tools**: each tool keeps its own URL and page (static, SEO, per-tool code split, its
  workers and memory freed on leave). Astro's `<ClientRouter />` can't be used with `security.csp`,
  so switching is a normal navigation made to look like one screen: links are prefetched on hover,
  a native cross-document view transition keeps the header and sidebar in place and fades only the
  main area, and `src/scripts/side-restore.js` (inlined right after the sidebar, its hash added to
  the CSP in `astro.config.ts`) restores the sidebar's search, scroll, open groups, "Previously used" and
  "Favorites" before the first paint (`<link rel="expect" blocking="render">`).
- **Sidebar search**: Ctrl/⌘ K or "/" (from any page; outside the dashboard it opens
  `/{lang}/tools/#search`). Lazy-loads `/search/<lang>.json` and filters with uFuzzy over localized
  title + keywords, English keywords as a fallback; Enter opens the best match. Every group starts
  collapsed; the current tool's group and a `#category` group open themselves, and only the groups
  the user opens are carried to the next page in the tab (sessionStorage), never across visits. Below 64rem the
  sidebar is a drawer on tool pages and the page itself on `/{lang}/tools/`.

## Internationalization
- Locales: `en` (source), `hi`, `es`, `ar` (RTL), `zh` (Simplified, `zh-Hans` in `hreflang`).
- Manual `src/pages/[lang]/` routing (no Astro `i18n` config) → `/en/…`, `/hi/…`. `/` is a tiny
  static page that redirects by saved choice, then `navigator.languages`, with plain links as a
  no-JS fallback.
  `hreflang` alternates on every page plus `x-default` → `/`.
- Messages are typed TS objects. `en.ts` is `as const`; other locales `satisfies` the derived
  type, so a missing key fails `tsc`. Extra keys fail via `satisfies` excess-property checks.
- ICU-lite formatter: `{name}` and `{count, plural, one {…} other {…}}` via `Intl.PluralRules`.
- `scripts/i18n-check.ts` (CI): fails on placeholder mismatches between locales, unbalanced
  ICU plurals or plurals without `other`, empty translations, unused tool message keys, and
  stale entries in review-status.json; warns on values identical to English and on core keys
  that look unused.
- A page passes only its tool's messages for its locale as island props. No runtime fetch.
- `src/i18n/review-status.json` lists, per locale, the translation files a native speaker has
  reviewed. Every other non-English file counts as machine-translated, and pages using it show a
  small "Machine-translated — help improve" link to the exact file.
- Layout uses logical properties only; `dir="rtl"` on `<html>` for Arabic; icons that imply
  direction are mirrored with a utility class.
- Fonts: Host Grotesk (UI, self-hosted Latin subset, preloaded) and Kalam (handwritten notes,
  Latin + Devanagari, loaded without preload); both OFL. Devanagari and Arabic UI text use system
  fonts first with self-hosted Noto subsets (OFL) via `unicode-range`; Chinese uses system CJK
  fonts only (a self-hosted SC font would be several MB). Language names in other scripts (the
  language menu) use system fonts, so the Noto files load only on `hi` and `ar` pages.
- Visual design: a notebook look. White paper, ink text, colour only as pen marks (a blue
  ballpoint and a yellow highlighter), small ink-black actions, short handwritten notes. Every
  size, space, radius and colour is a token in `src/styles/tokens.css`; `scripts/check-css.ts`
  fails on raw values elsewhere.
- The home before/after demo uses a real sample compressed by the tool
  (`scripts/hero-sample.ts`); the sizes shown are read from the files at build time.

## Privacy enforcement

Two CSPs, both enforced by the browser (a request must pass both):

1. **Header CSP** in `public/_headers` — the network fence:
   ```
   default-src 'self'; connect-src 'self'; img-src 'self' blob: data:;
   media-src 'self' blob:; font-src 'self'; worker-src 'self' blob:;
   manifest-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none';
   script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline';
   frame-ancestors 'none'
   ```
2. **Astro `security.csp`** — a per-page `<meta>` CSP built from the same directives
   (`src/config/csp.ts`) with SHA-256 hashes for inline scripts. Because both must pass, the
   header's `'unsafe-inline'` for scripts is narrowed to the hashed code. Styles keep
   `'unsafe-inline'`: React and react-aria set style attributes during SSR, which hashes can't
   cover. There are three small inline scripts, each hashed into the page's CSP: the theme
   setter in `Base.astro` (runs before paint so there is no flash), the sidebar state restore in
   `Sidebar.astro`, and the language pick on the root `/` page. Everything else, including the
   service worker registration, loads from files.

Tests:
- `e2e/fixtures.ts`: an automatic guard on **every** e2e test (tool flows, the crawl of every page
  in every locale, offline) served by `scripts/serve.ts` with the real `_headers`. It watches
  the page, any popup and the service worker, and fails on any request to another origin, any
  non-GET request, any WebSocket, any failed subresource (4xx/5xx), any CSP violation message,
  and any console or page error. `e2e/guard.spec.ts` breaks each rule on purpose to prove the
  guard notices.
- Browsers (`playwright.config.ts`): every e2e test runs in Chromium, Firefox and WebKit (Safari's
  engine); tests tagged `@mobile` also run on a Pixel 7 and an iPhone 15 profile. A few tests
  skip one engine where Playwright can't drive it the way a person would, each with its reason
  in the test: Firefox's offline mode doesn't reach the service worker, and Firefox drops the
  data of a paste event made by a script.
- `scripts/scan-dist.ts`: fails if built HTML, CSS or JS would contact another origin: loading
  attributes, `url()`/`@import`, and in scripts `fetch`/`import`/workers/WebSocket/`sendBeacon`/
  `window.open`, `new URL`, XHR `open`, `location` changes and `.src =` with an external literal.
- `src/config/csp.test.ts`: `_headers` must send exactly the shared CSP; no external origins,
  no `'unsafe-eval'`.

## PWA
- Workbox `generateSW` through @vite-pwa/astro; registered from `src/scripts/site.ts`
  (`injectRegister: false`).
- **No precache**: a first visit downloads nothing extra.
- **Runtime**: pages `NetworkFirst` (4 s timeout); `/_astro/`, `/fonts/`, `/vendor/` `CacheFirst`;
  search index, icons and favicon `StaleWhileRevalidate`.
- `keepThisPage` (site.ts): once the SW is ready, the current page and the same-origin files it
  already loaded are put in the caches (only `ok` responses), because a first visit happens
  before the SW controls the page. The page you landed on then works offline right away, and
  `html[data-offline-ready]` is set. Other tools work offline once
  visited.
- Updates: `skipWaiting` + `clientsClaim`; `/sw.js` is served `Cache-Control: no-cache`.

## CI (GitHub Actions)
`.github/workflows/ci.yml`. Every action is pinned to a full commit SHA, and
`pnpm-workspace.yaml` sets `minimumReleaseAge` (3 days), so a freshly published (possibly
hijacked) package version is never installed. Jobs:
1. **static**: `pnpm check` (gen + `astro check`), `pnpm lint` (ESLint, including the
   tool-isolation rules and size caps, + `check-css`), `pnpm i18n:check`, `pnpm readme --check`,
   `pnpm crap` (unit tests with coverage, then the CRAP check), `pnpm knip`, `pnpm dupes`. Each step
   runs even when an earlier one failed. See [guardrails.md](guardrails.md).
2. **build**: `pnpm build` = gen + vendor → `astro build` → `scan-dist` → `check-chunks` →
   `check-licenses`; uploads `dist/`.
3. **e2e** (Chromium, Firefox and WebKit, 3 shards each, on the built `dist/`): tool flows, crawl of every page × locale with an
   overflow check at 360 px, axe on en/ar × light/dark, sidebar, drop sheet, send to, offline,
   all under the guard fixture.
4. **lighthouse** (on the built `dist/`, `lighthouserc.json`, 5 URLs incl. RTL and Hindi pages):
   performance, accessibility, best practices and SEO each ≥ 95.
5. **secrets**: a pinned, checksum-checked gitleaks scans every commit of the tested branch.

CI also runs by hand from the Actions tab (`workflow_dispatch`). Git hooks (lefthook) and Claude
Code hooks run the same checks earlier; see [guardrails.md](guardrails.md).

Reports are uploaded as artifacts when a job fails.

Repository automation (each pinned to a commit SHA, with the narrowest token permissions):
- `labels.yml`: syncs `.github/labels.json` to the repo's labels when it changes on `main`.
- `pr-labels.yml`: `size:*` by changed lines, and `touches:guardrails` for files listed in
  `.github/guardrails` (read from the default branch, so a PR can't edit its own list).
- `vouch.yml`: `vouch:*` by author, from `.github/VOUCHED.td` and repo permissions.
- `stale.yml`: closes issues 7 days after `needs more info` was added, unless the reporter replied.
The two that run on pull requests use `pull_request_target` (to label PRs from forks) and only
read through the API; they never check out or run code from the pull request.

License check: a Vite plugin records the modules that end up in browser bundles (pages and
workers) during the build; `check-licenses` checks exactly those packages against an allowlist
(MIT, ISC, BSD-2-Clause, BSD-3-Clause, Apache-2.0, 0BSD, Unlicense, CC0-1.0, BlueOak-1.0.0,
OFL-1.1 for fonts, MPL-2.0 only for named packages) and writes `THIRD-PARTY.txt`. GPL/AGPL
always fail; LGPL/EPL fail unless the package is listed as approved in `docs/risks.md`.

## Single config
`src/config/site.ts` exports `{ name, domain, url, repoUrl, social }`. Layouts, metadata, the
web manifest, the About page and the README generator all read it, so the name or domain is a
one-line change. Nothing a visitor or reader sees spells the name out anywhere else; internal
identifiers (the package name, the IndexedDB and cache names) are fixed and never shown.
