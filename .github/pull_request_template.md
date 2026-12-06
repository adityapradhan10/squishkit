<!--
Read CONTRIBUTING.md before opening a pull request. Solve one thing per pull request, and use a
plain-language title (no "feat:" prefix, at most 72 characters), such as "Keep the crop ratio
when rotating". The title becomes the commit on main and a line in the release notes.
-->

## What and why

<!-- What this changes and why, in a sentence or two. Link the issue: Closes #123 -->

## Scope

<!-- Anything beyond that? Explain why it belongs here, or split it into its own pull request. -->

## Checklist

- [ ] Nothing leaves the device: no new request to another site, no upload, no tracking.
- [ ] New dependencies (if any) have an allowed license (`pnpm check:licenses`).
- [ ] All visible text goes through i18n, and the page works in Arabic (right to left).
- [ ] Checked at 360px wide, in light and dark themes, and with the keyboard alone.
- [ ] `pnpm check && pnpm lint && pnpm test && pnpm build && pnpm e2e` pass.

## Evidence

<!-- How you checked it: tests added or changed, and what you saw in a browser. Before/after
screenshots for visible changes, uploaded here, never committed. Say what you could not check.
"Tests pass" alone isn't enough. If an AI agent did the work, name the model and tool. -->
