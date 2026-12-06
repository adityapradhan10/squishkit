# Contributing

Thanks for helping. This project is a collection of small, private, browser-only tools, and a
few rules keep it that way. Please read them before opening a pull request.

## The rules that never bend

1. **Files never leave the device.** No backend, uploads, accounts, analytics, cloud APIs or
   third-party requests at runtime. Fonts, WebAssembly, models and workers are self-hosted. The
   Content Security Policy and the end-to-end network guard enforce this; a change that needs
   to relax either one will not be merged.
2. **Honest claims.** A tool ships only when it really works (see "Definition of done"). Counts
   come from the registry. No near-duplicate pages: presets of one tool are one tool.
3. **Licenses.** The project is MIT. Run `pnpm check:licenses` after adding a dependency. GPL and
   AGPL code can't be bundled; other copyleft (LGPL, EPL) needs an approved exception listed in
   `docs/risks.md` §1a. MPL-2.0 is fine per package, unmodified.
4. **Original work.** Don't copy code, text, icons or designs from other tool sites.

## Getting started

Requirements: Node 24 and pnpm (pinned in `package.json`; `corepack enable` picks it up).

```sh
pnpm install
pnpm dev
```

`pnpm install` also installs the git hooks (lefthook). They run the fast checks on each commit
and the rest before each push; please don't skip them. To run what CI runs by hand:

```sh
pnpm check && pnpm lint && pnpm i18n:check && pnpm crap && pnpm knip && pnpm dupes && pnpm build && pnpm e2e
```

[docs/guardrails.md](docs/guardrails.md) explains each check, its limits (function size,
complexity, test coverage, duplicate code) and what to do when one fails.

`pnpm build` draws each page's share image with Chromium, and `pnpm e2e` runs every test in
Chromium, Firefox and WebKit. Install them once with
`pnpm exec playwright install --with-deps chromium firefox webkit`; to run one engine, add
`--project=chromium` (or `firefox`, `webkit`).

## Adding a tool

1. Pick one from [docs/tools.md](docs/tools.md), or open an issue to propose a new one first.
2. Scaffold it: `pnpm new-tool <id> <category> [file|text|generator|calculator]`. Everything for a
   tool lives in `src/tools/<id>/`: `manifest.ts`, `logic.ts`, `ui.tsx`, `i18n/<locale>.ts`,
   `logic.test.ts`, `e2e.spec.ts` and `fixtures/`.
3. Build the UI from a shared shell in `src/shells/` (file, text, generator or calculator) unless
   it truly can't be. Keep `logic.ts` pure and DOM-free; heavy work goes in a worker and must be
   cancellable.
4. Never import another tool. Shared code goes in `src/lib/` (lint enforces both).
5. Remove the tool's row from `docs/tools.md` and run `pnpm readme` to update the README.
6. Set `status: 'ready'` only when the definition of done is met.

### Definition of done

- Works on real samples, including empty, damaged, large and non-Latin input.
- Unit tests for the logic and a Playwright test for the main flow.
- Usable by keyboard, at 360 px wide, in light and dark themes, and right-to-left (Arabic).
- Every visible string goes through i18n; numbers, dates and units use `Intl`.
- No network request carries user data (the e2e guard checks this on every test).

## Style

- TypeScript strict. CSS uses logical properties only (`margin-inline-start`, `ms-`, `start`…),
  never `left`/`right`, and every size and colour comes from a token in
  `src/styles/tokens.css` (`pnpm lint` checks both).
- Motion is used sparingly and always behind `prefers-reduced-motion: no-preference`.
- Storage (localStorage, IndexedDB) is optional: wrap it in `try`/`catch`.
- No `eval` or `new Function`; the CSP doesn't allow them.
- Small, focused commits with a message that says what changed and why.

### Commits

The first line is a plain sentence of at most 72 characters ("Add a page counter to PDF merge"),
without a `feat:` or `fix(ui):` prefix, and a blank line separates it from any body. The
`commit-msg` hook checks this.

### Branches, pull requests and releases

- `main` is always what's live. Nobody pushes to it directly, maintainers included.
- Work on a branch (in your fork, or here if you have write access), named for the change:
  `fix-crop-ratio`, `tool/pdf-rotate`. Open a pull request against `main`.
- Its title follows the commit rules above: it becomes the one commit on `main` (pull requests
  are squash-merged) and a line in the release notes. The `PR title` check enforces this.
- A maintainer merges once every check passes. Merging deploys: CI uploads the build it tested,
  checks the live site, and publishes a release (`vYYYY.MM.DD`) with notes grouped by the pull
  request's label (`bug`, `enhancement`, `new tool`, `translation`, ...).

## Translations

English (`en`) is the source. Every other locale must have the same keys, which TypeScript and
`pnpm i18n:check` verify. Most non-English text is machine-translated to start with; if you're a
native speaker and have reviewed a file, add it to `src/i18n/review-status.json` in your pull
request so its "machine-translated" notice goes away.

## Issues and labels

Open an issue with one of the forms (bug, new tool, improvement, translation, question); each one
asks for what we need and adds its labels. Labels mean:

| Label | Meaning |
|---|---|
| `bug`, `enhancement`, `new tool`, `translation`, `accessibility`, `privacy`, `documentation`, `question` | What kind of issue it is. |
| `needs-triage` | New; a maintainer hasn't looked yet. |
| `needs more info` | We asked you something. The issue closes 7 days after this label is added unless you reply. |
| `accepted` | Confirmed; anyone may pick it up. Comment first so two people don't do the same work. |
| `good first issue`, `help wanted` | Good places to start, and work we'd especially welcome. |
| `duplicate`, `wontfix`, `invalid` | Why an issue was closed. |

Pull requests are labelled automatically:

- `size:XS` to `size:XXL` by changed lines (tests, fixtures and the lockfile don't count). Small
  pull requests get reviewed sooner.
- `touches:guardrails` when they change a file listed in [.github/guardrails](.github/guardrails):
  the privacy fence, the build checks, CI or dependencies. These are read with extra care and
  need a clear reason in the description.
- `vouch:trusted`, `vouch:unvouched` or `vouch:denounced`, from [.github/VOUCHED.td](.github/VOUCHED.td).
  Unvouched is normal for a first contribution; it only tells reviewers to read more closely.

The labels themselves live in [.github/labels.json](.github/labels.json) and are synced to GitHub
when that file changes on `main`.

## Reporting security issues

Please don't open a public issue; see [SECURITY.md](SECURITY.md).
