# Licenses, browser limits and risks

What the project can and can't ship, and why. For packages that wrap native code, the *wrapped*
code's license is what matters and is noted. Every dependency is checked again with
`pnpm check:licenses` when the tool that needs it is built.

## 1. License constraints and how they are handled

| # | Area | Problem | Options |
|---|---|---|---|
| L1 | Video transcoding beyond WebCodecs | `@ffmpeg/core` and `@ffmpeg/core-mt` are **GPL-2.0-or-later** (x264/x265 etc.). | WebCodecs + Mediabunny (MPL-2.0, unmodified) covers MP4/WebM/MOV/MKV. AVI/WMV/FLV and old codecs are not offered; a custom LGPL ffmpeg build would be considered only if there is real demand. |
| L2 | MP3 encoding | Every usable encoder is LAME (LGPL). `lamejs` is LGPL-3.0; `wasm-media-encoders` (MIT wrapper) and `@mediabunny/mp3-encoder` (MPL-2.0 wrapper) both embed LAME. | One LAME-based WASM encoder, LGPL, shipped as a separate file (approved exception, see §1a). MP3 patents expired in 2017. |
| L3 | HEIC/HEIF input | `libheif` / `libheif-js` are **LGPL-3.0**; HEVC is patent-encumbered. Only Safari 17+ decodes HEIC natively. | libheif as a separate WASM file (approved exception, see §1a), used only when native decoding fails. HEIC tool pages carry a short note. The HEVC patent risk is judged low for a free, non-commercial open-source site. |
| L4 | PGP encrypt/sign | `openpgp` is **LGPL-3.0+**. | Not planned: AES-GCM encryption covers the common case. Could be added as a separate LGPL file if there is demand. |
| L5 | Audio time-stretch | `soundtouchjs` is **LGPL-2.1**. | Our own WSOLA time-stretch (MIT). |
| L6 | Graphviz | `@viz-js/viz` is MIT but bundles Graphviz (**EPL-1.0**, weak copyleft, not GPL). | EPL-1.0 for the DOT viewer only, as a separate file (approved exception, see §1a). |
| L7 | Background removal | `@imgly/background-removal` uses an AGPL-licensed setup; RMBG-1.4/2.0 models are **CC BY-NC** (non-commercial). Both excluded. | Use onnxruntime-web (MIT) with U²-Net/IS-Net or MODNet weights (Apache-2.0). Quality is good on portraits/products, mediocre on hair/complex scenes. Will label as such. |
| L8 | User-agent parsing | `ua-parser-js` v2 is **AGPL-3.0**. | Use `bowser` (MIT). |
| L9 | PDF engines | `mupdf` (and mupdf.js) is **AGPL-3.0**; Ghostscript is AGPL. Excluded. | pdf.js (Apache-2.0) for rendering/text, @cantoo/pdf-lib (MIT, maintained fork of the unmaintained pdf-lib) for editing, qpdf WASM (Apache-2.0) for encryption/repair. |
| L10 | jszip | Dual MIT/GPL-3.0 — usable under MIT, but avoid ambiguity. | Use fflate (MIT) and @zip.js/zip.js (BSD-3, for AES ZIP). |
| L11 | Spell-check dictionaries | Hunspell dictionaries vary (LGPL, MPL, GPL) per language. `dictionary-en` is MIT/BSD. | Ship only dictionaries with permissive licenses; others listed as unavailable. |

### 1a. Approved copyleft exceptions

These are the only non-permissive components allowed. The CI license check fails on any
other GPL/AGPL/LGPL/EPL package.

| Component | License | Used by | How it ships |
|---|---|---|---|
| libheif (+ libde265 decoder) | LGPL-3.0 | HEIC tools | Own WASM file, loaded only on HEIC tool pages |
| LAME MP3 encoder (via `@mediabunny/mp3-encoder` 1.66.5, MPL-2.0) | LGPL-2.0+ | MP3 output in audio/video tools (`extract-audio`, `audio-convert`) | Own file (a chunk of its own, WASM inlined), loaded only when MP3 output is chosen (used even where the browser has its own MP3 encoder) |
| Graphviz (via @viz-js/viz) | EPL-1.0 | `graphviz` | Own chunk, loaded only on that tool's page |

Obligations we meet for each:
- The component is never merged into our bundles. It ships as its own file, so users can replace it.
- Its license text is in `/licenses.txt` (generated at build) and listed on the About page.
- The About page links to the exact upstream source version. Our build script for the WASM file lives in the repo.
- Our own code stays MIT. Forks inherit these obligations only if they keep these files.

LAME specifics (`extract-audio`, `audio-convert`): the wrapper is `@mediabunny/mp3-encoder`, MPL-2.0, unmodified. It
embeds LAME 3.100 (unmodified source tarball, SHA-256 `ddfe36ca…da1e`) built with Emscripten 4.0.21,
WASM SHA-256 `8cdb32ad…3f6f`; the package README has the exact build commands. We do not rebuild it
ourselves: the prebuilt, provenance-attested npm package is used as published. `scripts/check-chunks.ts`
fails the build if the LAME code shares a file with any other library or reaches any page's main
thread. `scripts/check-licenses.ts` writes LAME's LGPL text, the source link, both hashes and the
rebuild note into `/licenses/THIRD-PARTY.txt`; the About page and the MP3 option link to the LAME source.

The specific npm wrapper for each (for example `libheif-js` and `wasm-media-encoders`) is chosen and its
provenance checked when the tool is built. The wrapper's own license must be permissive.

Allowed but worth noting: Mediabunny (and its `@mediabunny/flac-encoder`, which embeds BSD-3 libFLAC), lightningcss, ical.js, axe-core and DOMPurify (as
Apache-2.0 option) are MPL-2.0 — file-level copyleft, fine for unmodified use in an MIT
project as long as their license notices ship (we generate `/licenses.txt` at build).
Fonts are OFL-1.1. The EFF diceware wordlist is CC BY 3.0 (attribution on the tool page).

## 2. Cannot be done well in a browser (listed, **not built**)

Building weak versions would break the "honest claims" rule.

- **Word/Excel/PowerPoint → PDF with fidelity** — needs LibreOffice (WASM builds are 100+ MB
  and MPL/LGPL mixed). We offer DOCX → text/Markdown and a DOCX *viewer* instead.
- **PDF → editable Word** — layout reconstruction is unreliable without server-side ML.
- **True PDF text editing** (reflowing existing text) — we offer overlay editing
  (add text/images/whiteout) and say so.
- **PDF/A conversion with validation** — needs veraPDF/Ghostscript-class tooling.
- **RAR creation** — proprietary format; extraction only (via libarchive).
- **Grammar checking, translation, speech-to-text via Web Speech API** — the browser
  speech API sends audio to a cloud service in Chrome; translation/grammar need cloud or
  very large models. Speech-to-text is planned only with a local Whisper model (see §3).
- **Anything that needs live data**: currency rates, IP lookup, speed test, link
  unshortening, "have I been pwned", URL screenshot/fetching, YouTube thumbnail grabbing.
- **Secure file shredding** — browsers cannot overwrite files on disk.
- **Social post/receipt mockups that imitate real brands** — impersonation risk; excluded.
  The invoice/receipt maker is for your own business and uses neutral templates.

## 3. Feasible but hard (flagged in the inventory)

| Area | Risk | Mitigation |
|---|---|---|
| PDF compression | Results vary wildly; text-only PDFs barely shrink. | Recompress embedded images + object streams (qpdf); show the real before/after size; never promise a percentage. |
| Large files (video, big PDFs, 1 GB CSV) | Memory limits on mobile (~1–2 GB tab budget). | Stream where formats allow; per-tool memory budget in manifest; warn before starting; cancel always available. |
| WebCodecs coverage | Encoders differ by browser (Firefox desktop has VideoEncoder from v130; AAC encode varies; Safari H.264 only for some profiles). | Feature-detect per codec; hide unavailable output formats with an explanation. |
| OCR | Tesseract quality on photos is mediocre; language data 2–15 MB each. | Self-host `tessdata_fast` for the site languages (eng, hin, spa, ara, chi_sim); load on demand. |
| Speech-to-text (Whisper) | Models 40–150 MB, slow on mid-range phones. | Opt-in download with the size shown, `tiny`/`base` only; chunk files > 25 MiB. |
| Image upscaling | Slow on CPU; model size. | WebGPU when available, small model, 2× only. |
| Face blur (auto) | Detection misses → privacy false sense of security. | Always show detections for manual review + manual add boxes. |
| Text-to-speech | Some browser voices are cloud-backed (e.g. Chrome's "Google" voices). | Only list voices with `localService === true`. |
| HTML/CSS live preview | `srcdoc` iframes inherit our CSP, so user JS won't run. | Tool is HTML+CSS only, stated clearly. |
| JSON Schema validation | `ajv` compiles validators with `new Function` (blocked by our CSP). | Use `@cfworker/json-schema` (MIT, no eval). |
| CSP + inline styles | Astro's meta CSP with style hashes would block SSR `style=""` attributes. | Keep `'unsafe-inline'` in `style-src` (Astro then emits no style hashes); scripts stay hashed. |
| SheetJS | npm `xlsx@0.18.5` is stale; current builds are distributed from the SheetJS CDN as a tarball (Apache-2.0). | Vendor the tarball into the repo (pnpm `file:` dependency) — no runtime CDN. |
| pdf-lib | Upstream unmaintained since 2022. | Use `@cantoo/pdf-lib` (MIT, actively maintained). |
| Maps (GPX/GeoJSON, photo GPS) | Map tiles are third-party requests. | Draw shapes on a plain canvas without a basemap; show coordinates as text. |

## 4. Product risks

- **Affiliation.** Other browser toolbox sites exist. This project never references, copies or
  implies affiliation with any of them.
- **Counts.** Presets of one tool (unit types, platform sizes, PDF page operations) are one tool,
  so the catalogue is smaller than sites that publish a page per preset. Public numbers always
  come from the registry's `ready` tools.
- **Translation quality.** Hindi, Spanish, Arabic and Chinese start machine-translated and are
  flagged on the page until a native speaker reviews them; tool names in search may read
  unnaturally until then.
- **Size of the roadmap.** Hundreds of tools at "done" quality (unit + e2e + a11y + RTL) is a lot
  of work; they are built in small batches, each fully tested, rather than all at once.
- **Browser support baseline.** Target: last 2 versions of Chrome/Edge/Firefox/Safari,
  Safari iOS 17+, Chrome Android. Tools that need Chromium-only APIs (File System Access,
  Local Font Access, EyeDropper) must degrade or say so.
