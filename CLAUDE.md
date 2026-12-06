# CLAUDE.md — working rules for this repo

Browser-only, MIT-licensed toolbox for images, PDFs, text, code, data and everyday tasks.
Read `docs/architecture.md` before structural changes, `docs/tools.md` (planned tools) before
adding tools, and `docs/guardrails.md` when a check fails. `CONTRIBUTING.md` is the public version
of these rules.

## Non-negotiables
1. **Files never leave the device.** No backend, accounts, uploads, analytics or cloud AI.
   No third-party requests at runtime: fonts, WASM, models and workers are self-hosted.
   Enforced by the CSP in `public/_headers` + Astro `security.csp`, and by the
   network-isolation Playwright test (fails on any non-self origin or non-GET request).
2. **Original work.** Other toolbox sites are a category reference only. Never copy their code,
   text, branding, icons, layout or visual design. Never imply affiliation.
3. **Honest claims.** Never ship a tool that doesn't work (`status: 'ready'` only after the
   definition of done below). Every count is computed from the generated registry. No
   near-duplicate pages (presets of one tool are one tool). No invented users, testimonials,
   sponsors or stats.
4. **MIT.** Check every dependency's license before adding it (`pnpm check:licenses`).
   Never bundle GPL/AGPL. LGPL, EPL and other copyleft need an explicit owner approval
   recorded in `docs/risks.md` §1a (currently: libheif, LAME, Graphviz — each shipped as its own
   file, never merged into our bundles). MPL-2.0 is allowed per package, unmodified.
5. **Name in one place.** Product name, domain, repo URL and social handles live only in
   `src/config/site.ts`. Everything else imports from there. (LICENSE says "the project
   contributors" on purpose.)

## Stack (pinned; check official docs, not memory, before upgrading)
TypeScript 6.0 strict (not 7 until typescript-eslint and @astrojs/check support it) · pnpm ·
Astro 7 static output + React 19 islands · Tailwind 4 with tokens as CSS variables ·
react-aria-components · Web Workers + lazily loaded WASM · @vite-pwa/astro (runtime caching
only) · Vitest · Playwright + axe · GitHub Actions.

## Conventions
- One tool = one folder `src/tools/<id>/`: `manifest.ts`, `logic.ts`, `ui.tsx`,
  `i18n/<locale>.ts`, `logic.test.ts`, `e2e.spec.ts`, `fixtures/`. Create it with `pnpm new-tool`.
- Tool ids are kebab-case, stable forever (they are URLs). Primary category is exactly one.
- Logic is pure and DOM-free where possible; heavy work runs in a worker and supports cancel.
- A tool's UI is built from a shared shell (`src/shells/*`) unless it truly cannot be.
- Never import one tool from another, and shared code never imports a tool. Shared code goes in
  `src/lib/`. (Lint-enforced.)
- Third-party code is `import()`ed on demand only inside the tool that needs it, or in the
  worker-side shared libraries `src/lib/image/` and `src/lib/pdf/`. (Lint-enforced.)
- CSS: logical properties only (`ms-`, `pe-`, `start`, `end`, `inline-size`...). No `left/right`.
- Motion: the "squish" is used sparingly, always behind `prefers-reduced-motion: no-preference`.
- All visible text goes through i18n. `en` is the source; other locales must satisfy its type.
  Machine-translated strings are marked in `src/i18n/review-status.json`.
- Numbers, dates, units: `Intl` only.
- Storage: localStorage/IndexedDB wrapped in try/catch; the app must work without them.
- No `eval`/`new Function` (CSP has no `unsafe-eval`). Prefer libraries that don't need it.

## Definition of done (per tool)
Works on real samples incl. empty, corrupt, large and non-Latin inputs · unit tests for logic ·
Playwright test for the main flow · keyboard, 360px mobile, both themes, RTL · all text
translatable · no network request carries user data.

## Workflow
- New tools come from `docs/tools.md` in small batches. Stop after each batch and wait for the
  owner's go-ahead. Remove a tool's row there when it is built, and run `pnpm readme`.
- Small focused commits on a branch; every change reaches `main` through a squash-merged pull
  request, and merging deploys to production (`docs/hosting.md`). Never push, open or merge a pull
  request, publish or deploy without asking. No `Co-Authored-By` line for Claude (the commit-msg
  hook rejects it).
- Never skip or weaken a guardrail (git hooks, ESLint config, CRAP, knip, jscpd, gitleaks, their
  baselines). Fix the code instead. Baselines (`eslint-suppressions.json`,
  `scripts/guardrails/crap-baseline.json`, `.jscpd-baseline.json`) may only shrink.
  See `docs/guardrails.md`.
- Before saying something works: typecheck, lint, unit tests, production build, e2e, and look
  at it in a real browser. Report unfinished/untested/uncertain items plainly.
