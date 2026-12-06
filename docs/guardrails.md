# Guardrails

The checks that let code (much of it written with AI agents) merge without a line-by-line
review of every rule. Each guardrail is a tool, not a convention: when the check passes, the rule
holds. The project rules themselves are in [CLAUDE.md](../CLAUDE.md) and
[CONTRIBUTING.md](../CONTRIBUTING.md); the privacy fence (CSP, network guard, `scan-dist`) is in
[architecture.md](architecture.md).

| Command           | What it runs                                                                  |
| ----------------- | ----------------------------------------------------------------------------- |
| `pnpm check`      | `astro check` (TypeScript, strictest)                                         |
| `pnpm lint`       | ESLint with warnings as errors, then `check-css` (logical properties, tokens) |
| `pnpm i18n:check` | Translation keys, placeholders, unused keys                                   |
| `pnpm test`       | Vitest                                                                        |
| `pnpm crap`       | Vitest with coverage, then the CRAP check                                     |
| `pnpm knip`       | Unused files, exports and dependencies                                        |
| `pnpm dupes`      | Duplicate code                                                                |

## Baselines: old debt may only shrink

The guardrails arrived after 50 tools were built, and some of that code breaks them. Rather than
loosen the limits, each check records today's failures in a baseline file. A check then fails on:

- anything **new** (a new function over a limit, a new clone, a new lint violation), and
- anything **worse** (a baselined function whose CRAP score went up, one more violation of a rule
  in a file).

ESLint and the CRAP check also fail when the baseline lists **more than is still there**, so an
improvement has to be recorded in the same change. Nothing is ever added to a baseline by hand.

| Check  | Baseline                                   | After fixing old debt, run                                          |
| ------ | ------------------------------------------ | ------------------------------------------------------------------- |
| ESLint | `eslint-suppressions.json` (rule × file)   | `pnpm exec eslint . --prune-suppressions`                           |
| CRAP   | `scripts/guardrails/crap-baseline.json`    | `pnpm crap:baseline`                                                |
| jscpd  | `.jscpd-baseline.json` (clone fingerprint) | `pnpm exec jscpd --baseline .jscpd-baseline.json --update-baseline` |

Only regenerate a baseline after removing debt, and check the diff only removes entries (or
lowers scores). A baseline that grows is a guardrail weakened; it is listed in
`.github/guardrails`, so such a pull request gets `touches:guardrails` and a person's review.

## Lint

Config is `eslint.config.js`. `pnpm lint` runs with `--max-warnings 0`, so warnings fail too.

| Check            | What it stops                                                                                         |
| ---------------- | ----------------------------------------------------------------------------------------------------- |
| Correctness      | `@eslint/js` recommended, `typescript-eslint` strict, Astro recommended, React hooks (deps as errors) |
| No `eval`        | `eval`, implied eval and `new Function` (the CSP has no `unsafe-eval`)                                |
| Logical CSS      | `left`/`right` in style strings and Tailwind classes                                                  |
| Tool isolation   | A tool importing another tool, shared code importing a tool, third-party `import()` outside its place |
| Size caps        | Complexity above 10, nesting deeper than 3, more than 3 parameters, files over 250 lines              |
| No inline config | `eslint-disable` comments do nothing (`noInlineConfig`): an exception is a change to the config       |

Tests, e2e flows and message catalogs are exempt from the size caps.

## CRAP score

CRAP = complexity² × (1 − coverage)³ + complexity, per function. Inline callbacks are scored on
their own, and a function's coverage counts only its own statements. Complexity counts the same
branches as ESLint's `complexity` rule. `pnpm crap` runs Vitest with v8 coverage, then
[`scripts/guardrails/crap.ts`](../scripts/guardrails/crap.ts) parses each source file in `src`,
`scripts` and `.claude/hooks` with oxc-parser and fails on any function above its threshold that
the baseline doesn't allow:

| Files  | Threshold | Effect                                                                                         |
| ------ | --------- | ---------------------------------------------------------------------------------------------- |
| `.ts`  | 15        | Untested functions pass up to complexity 3. At complexity 10, about two thirds must be covered |
| `.tsx` | 30        | Untested components pass up to complexity 5                                                    |

Simple code can stay untested; complex code can't. Only unit-test coverage counts, not e2e, so
branching logic belongs in a tool's pure `logic.ts` with its tests, and the UI stays thin. CI runs
`pnpm crap` in place of `pnpm test`.

## Unused code

`pnpm knip` (config in `knip.json`) fails on unused files, exports and dependencies. Delete what
is unused, or add it in the change that first uses it. Generated routes and each tool's manifest,
UI and messages are entry points, because `scripts/gen.ts` wires them up.

## Duplicate code

`pnpm dupes` runs jscpd (config in `.jscpd.json`) over `src`, `scripts`, `e2e` and
`.claude/hooks`, and fails on any new block of 5 or more lines and 50 or more tokens that appears
twice. Tests, fixtures and message catalogs are left out. Tools can't import each other, so code
two tools share moves to `src/lib/` or a shell in `src/shells/`.

## Secrets

gitleaks stops passwords, API keys and tokens from being committed. The pre-commit hook scans
staged changes when gitleaks is installed (a standalone binary, not an npm package: see
[installing](https://github.com/gitleaks/gitleaks#installing)); without it the hook prints a
warning and lets the commit through. The `secrets` CI job always runs: it downloads a pinned,
checksum-checked gitleaks and scans every commit of the tested branch, so a secret added and later
deleted still fails. A secret that reached a pushed commit must be rotated, not just removed.

A false positive gets an allowlist in [`.gitleaks.toml`](../.gitleaks.toml) scoped to one rule,
the files involved and one exact pattern (today: the public jwt.io sample token). Don't use
`.gitleaksignore`: its fingerprints name a commit, so a squash merge brings the finding back.

## Hooks

Git hooks are in `lefthook.yml` and install with `pnpm install`:

| Hook       | Runs                                                                                                                                                                                                  |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| pre-commit | The private deny-list check; gitleaks on staged files; ESLint on staged files; `check-css`; `pnpm i18n:check` when messages changed; `pnpm check`                                                     |
| commit-msg | [`commit-message.ts`](../scripts/guardrails/commit-message.ts): a first line of at most 72 characters, no `feat:`-style prefix, a blank line before any body, and no `Co-Authored-By` line for Claude |
| pre-push   | Blocks refs outside branches and tags, and more than one branch per push; the deny-list check on pushed commits; `pnpm lint`, `pnpm crap`, `pnpm dupes`, `pnpm knip`                                  |

The ref guard matters here: tools keep local-only refs (checkpoints, notes) in the repository, and
`git push --all` or `--mirror` would publish them.

### Private names

`.git/info/deny-words` is a local, untracked list of phrases (one per line, case-insensitive, `#`
for comments) that must never reach the repository or GitHub. The pre-commit hook checks staged
lines against it, and the pre-push hook checks the messages and added lines of the commits being
pushed. No list, nothing to check.

### Claude Code hooks

`.claude/settings.json` keeps agents on the same rails:

- **Skip block:** a Bash call that would skip git hooks is refused: the no-verify flag (quoted or
  not, or shortened as git allows) on any git subcommand, `git commit -n`, `LEFTHOOK=0` or
  `LEFTHOOK=false`, `LEFTHOOK_EXCLUDE`, `lefthook uninstall`, or pointing `core.hooksPath`
  elsewhere (with `git config`, `git -c`, `git --config-env` or `GIT_CONFIG_KEY_<n>`). It reads the
  command as Bash does, including `bash -c`, `eval` and heredocs fed to a shell. This blocks the
  common ways, not every way; CI is the real gate. The parsing lives in
  [`hook-skips.ts`](../scripts/guardrails/hook-skips.ts), with tests.
- **Lint on edit:** every edited source file is linted with ESLint, and problems go straight back
  to the agent.

Hooks catch problems early; CI is the gate. It reruns every check above, plus the build, e2e and
Lighthouse, so code that skipped a hook can't merge. Commit messages are checked by the local hook,
and pull request titles by the `PR title` workflow with the same rules: a squash merge makes the
title the commit's first line on `main`.

## When a check fails

Change the code to satisfy the check. Typical fixes:

- **Complexity, nesting:** split the function, or move the branching into a pure function that
  returns a value (in the tool's `logic.ts`, or `src/lib/`).
- **Parameters:** pass one object instead of a long list.
- **CRAP:** test the function, or split it so each part is simpler.
- **Duplicate code:** move the shared part into `src/lib/` or a shell, and import it from both.
- **Unused code:** delete it, or add it in the change that first uses it.
- **Stale baseline:** you removed debt; record it with the command in the baselines table.
- **Secrets:** take the value out. A real secret that was committed must be rotated.

Guardrail config changes only on purpose, in its own commit, and gets a person's review.
