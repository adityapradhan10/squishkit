# Hosting

The site is a folder of static files (`dist/` after `pnpm build`) plus one headers file. Host
limits below come from each host's official docs; check them again before relying on a number.

## Requirements
- Static files only. No server code, no functions.
- Custom response headers (for the CSP network fence and security headers).
- Per-route headers for tools that need cross-origin isolation (COOP/COEP); none do yet.
- Individual files up to the largest self-hosted WASM/model we ship.

## Expected output size
- Pages: tools × 5 locales + a few static pages per locale.
  With every planned tool built (about 400, see `docs/tools.md`) that is roughly **2,100 HTML files**.
- Share images: one PNG per HTML page (about 60 kB each), so another ~2,100 files and ~130 MB.
- Assets: JS/CSS chunks (a few per tool), WASM binaries, fonts, OCR language data,
  any ML models. Estimated **< 6,500 files** in total with every planned tool built.
- Largest planned single files: OCR language data (eng `tessdata_fast` ≈ 4 MB),
  onnxruntime-web WASM (~10–25 MB depending on build), background-removal model
  (must be chunked if > 25 MiB). DuckDB-wasm (~30+ MB) is avoided for this reason.

## Host comparison

| Host | Files | Max file | Headers | Verdict |
|---|---|---|---|---|
| **Cloudflare Workers Static Assets** | 20,000 free / 100,000 paid (Wrangler ≥ 4.34) | 25 MiB | `_headers` (100 rules, 2,000 chars/line) | **Recommended** |
| Cloudflare Pages | 20,000 free / 100,000 paid | 25 MiB | `_headers` (100 rules, 2,000 chars/line) | Good |
| Netlify | not stated on the headers page (check deploy limits before relying on it) | not stated | `_headers` or `netlify.toml` | Good |
| GitHub Pages | site ≤ 1 GB, 10-min deploy, ~100 GB/month soft bandwidth | not stated on limits page | **No custom headers** | Not recommended: CSP would be `<meta>` only (no `frame-ancestors`, no COOP/COEP) |

Sources: developers.cloudflare.com/pages/platform/limits/, /pages/configuration/headers/,
/workers/platform/limits/, docs.netlify.com/routing/headers/,
docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits.

The 100-rule `_headers` cap matters once tools need cross-origin isolation (multithreaded WASM):
per-route COOP/COEP must then be grouped by a path pattern, not one rule per tool. **No shipped
tool needs it yet**, so there is no such rule today. When the first one arrives, add a build
step that writes those rules and fails above 90 rules.

## Headers (`public/_headers`, a static file)

The file is copied to `dist/` unchanged; `scripts/serve.ts` (preview and Playwright) applies the
same file, so tests run with the real headers. `src/config/csp.test.ts` asserts that its CSP line
equals `headerCsp` in `src/config/csp.ts` and that HSTS is present. Current rules:

- `/*`: `Content-Security-Policy` (the network fence), `X-Content-Type-Options: nosniff`,
  `Referrer-Policy: no-referrer`, `Cross-Origin-Opener-Policy: same-origin`,
  `Cross-Origin-Resource-Policy: same-origin`, `Permissions-Policy` (camera, microphone,
  geolocation, payment and USB all off), `X-Frame-Options: DENY`, and
  `Strict-Transport-Security: max-age=31536000; includeSubDomains`.
- `/_astro/*` and `/fonts/*`: one-year immutable caching (file names are content-hashed).
- `/sw.js`: `no-cache`, so a new service worker is picked up.
- `/manifest.webmanifest`: its content type.

HSTS has no `preload` on purpose: joining the browsers' preload list is hard to undo. Camera and microphone are off because no shipped tool uses them; a future QR
scanner or recorder must relax `Permissions-Policy` for its own path only. Header lines must
stay under 2,000 characters (Cloudflare's limit).

## Deploying

1. `pnpm install --frozen-lockfile && pnpm exec playwright install --with-deps chromium && pnpm build`.
   The build draws the share images with Chromium, and fails if any privacy, bundle-size or
   license check fails, so a successful build is deployable. Build in CI (or locally) and upload
   the result; a host's own build image usually has no Chromium.
2. Upload `dist/` as static assets. `dist/_headers` is already in the Cloudflare/Netlify format;
   on another host, configure the same headers by hand and test them.
3. After deploying, check one page's response headers (the CSP and HSTS lines) and open a tool
   with the browser's network panel to confirm every request goes to the site's own origin.

`pnpm preview` serves `dist/` locally with exactly these headers (it is what the e2e tests and
Lighthouse use), so headers can be tested before deploying.
