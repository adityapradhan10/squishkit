# Planned tools

The roadmap: tools that are **planned but not built yet**, 353 in all. Tools that already exist
live in `src/tools/<id>/` and are listed on the site; they are not repeated here. Public counts
always come from the generated registry, never from this file.

When you build a tool from this list, remove its row in the same change. `pnpm test` fails if a
row's id matches an existing tool, if an id repeats, or if a count below is off. Ideas for new
tools are welcome as issues; see `CONTRIBUTING.md`.

## How to read this
- Each tool appears **once**, under its primary category. `+cat` in Notes lists the other
  categories it would also appear under in navigation.
- Ids are proposals until the tool is built; once built, an id is a URL and never changes.
- **Approach · library (license)**: `native` = browser APIs + our own MIT code. Every library is
  checked again with `pnpm check:licenses` when the tool is built.
- **D** (difficulty): S ≈ under a day, M ≈ 1–3 days, L ≈ 1–2 weeks, XL = research-grade.
- ⚠ = browser caveat or license condition; see `docs/risks.md` (L1–L11).
- **Presets count once.** A unit converter with 15 unit families is one tool. Requests folded
  into another tool are listed at the end.

Library license shorthands used below: jSquash = @jsquash/* (Apache-2.0); pdf.js = pdfjs-dist
(Apache-2.0); pdf-lib = @cantoo/pdf-lib (MIT); qpdf = qpdf WASM (Apache-2.0); Mediabunny
(MPL-2.0); fflate (MIT); hash-wasm (MIT); CodeMirror 6 (MIT); jsdiff = diff (BSD-3);
culori (MIT); uPlot (MIT); SheetJS CE (Apache-2.0, vendored tarball); ORT = onnxruntime-web
(MIT); zxing-wasm (MIT; zxing-cpp Apache-2.0).

---

## Developer (73)

| id | Tool | Approach · library (license) | D | Notes |
|---|---|---|---|---|
| html-entities | HTML Entity Encode / Decode | own table from WHATWG entities list (BSD-3 spec data) | S |  |
| string-escape | String Escaper | own: JSON, JS, HTML, XML, CSV, SQL, regex, shell | S |  |
| subnet-calc | IP / Subnet Calculator | own: IPv4 + IPv6 CIDR, ranges, masks | M |  |
| json-toml | JSON ↔ TOML | smol-toml (BSD-3) | S |  |
| json-xml | JSON ↔ XML | fast-xml-parser (MIT) | S |  |
| env-json | .env / INI ↔ JSON | own parser | S |  |
| json-schema-validate | JSON Schema Validator | @cfworker/json-schema (MIT; no eval — ajv needs `new Function`) | M |  |
| json-schema-infer | JSON Schema from Sample | own inference | M |  |
| json-query | JSONPath & JMESPath Tester | jsonpath-plus (MIT, safe mode), jmespath (Apache-2.0) | S |  |
| jq | jq Playground | jq-web (ISC; jq MIT) WASM | M |  |
| json-repair | JSON Repair | jsonrepair (ISC) | S |  |
| json-viewer | JSON Tree Viewer (large files) | own virtualized tree, worker parse | M | +data |
| xml-format | XML Formatter & Validator | native DOMParser + own printer | S |  |
| xpath | XPath Tester | native `document.evaluate` | S |  |
| html-format | HTML Formatter | prettier standalone (MIT) | M |  |
| css-format | CSS Beautify & Minify | prettier (MIT) + csso (MIT) | S | +design |
| js-format | JavaScript / TS Formatter | prettier standalone (MIT) | M |  |
| js-minify | JavaScript Minifier | terser (BSD-2) | M |  |
| html-minify | HTML Minifier | html-minifier-terser (MIT) | S |  |
| sql-playground | SQLite Playground | sql.js (MIT; SQLite public domain) | M | +data |
| graphql-format | GraphQL Formatter & Validator | graphql (MIT) | S |  |
| ts-to-js | TypeScript / JSX → JavaScript | sucrase (MIT) | S |  |
| html-to-jsx | HTML → JSX | own converter | M |  |
| svg-to-jsx | SVG → React Component | svgo (MIT) + own | S | +design |
| curl-convert | cURL → Code | curlconverter (MIT; tree-sitter WASM) | M |  |
| jwt-sign | JWT Encoder / Signer | jose (MIT), local keys only | M | +privacy |
| jwk-pem | JWK ↔ PEM Converter | jose (MIT) | S |  |
| keypair | Key Pair Generator (RSA, EC, Ed25519; PEM/JWK/OpenSSH) | WebCrypto + own OpenSSH encoder | M | +privacy |
| cert-decode | X.509 Certificate & CSR Decoder | @peculiar/x509 (MIT) | M |  |
| csr-generate | CSR Generator | pkijs (BSD-3) + WebCrypto | M |  |
| hmac | HMAC Generator | WebCrypto | S |  |
| password-hash | bcrypt / Argon2 / scrypt Hash & Verify | hash-wasm (MIT) | S | +privacy |
| base-n | Base32 / Base58 / Base85 Encoder | own | S |  |
| text-binary | Text ↔ Binary / Hex / Decimal | native `TextEncoder` | S | +text |
| unicode-inspect | Unicode Inspector (code points, escapes, normalization) | native + own; names from UCD subset (Unicode license, permissive) | M | +text |
| punycode | Punycode / IDN Converter | native `URL` + own decoder | S |  |
| text-encoding | Text Encoding Converter (UTF-8/16, Latin-1, Shift_JIS…) | native `TextDecoder`; encoder tables own | M | +text |
| float-inspect | IEEE-754 Float Inspector | native DataView | S |  |
| bitwise | Bitwise Calculator | native BigInt | S |  |
| chmod | chmod Calculator | own | S |  |
| semver | Semver Range Tester | semver (ISC) | S |  |
| http-status | HTTP Status Code Reference | own data | S |  |
| mime-lookup | MIME Type Lookup | mime-db (MIT) | S | +files |
| http-headers | HTTP Header & Cookie Parser | own | S |  |
| csp-build | CSP Builder & Evaluator | own | M | +privacy |
| user-agent | User-Agent Parser | bowser (MIT; ua-parser-js v2 is AGPL ⚠L8) | S |  |
| browser-info | Browser & Device Info | native feature detection | S | +privacy |
| keycode | Keyboard Event Inspector | native | S |  |
| clipboard-inspect | Clipboard Inspector (all MIME types) | native Clipboard API | S |  |
| data-uri | File ↔ Data URI | native FileReader | S | +images |
| meta-tags | Meta & Open Graph Tag Generator | own; preview from pasted values only (no fetching) | S | +social |
| og-preview | Social Preview Checker (paste HTML) | own renderer, no fetching | S | +social |
| robots | robots.txt Generator & Tester | own | S |  |
| utm | UTM Link Builder | native `URL` | S | +business |
| license-gen | Open Source License Picker | SPDX license texts (license-list-data, CC0) | S |  |
| compose | docker run → Compose | composerize (MIT) | S |  |
| protobuf-decode | Protobuf Decoder (schema-less + .proto) | protobufjs (BSD-3) | M |  |
| binary-json | MessagePack / CBOR ↔ JSON | @msgpack/msgpack (ISC), cbor-x (MIT) | S |  |
| wasm-wat | WASM ↔ WAT | wabt (Apache-2.0) | M |  |
| har-view | HAR File Viewer | own; virtualized table | M |  |
| log-view | Log File Explorer | own; worker indexing, level filters | M | +files |
| patch-view | Unified Diff Viewer | diff2html (MIT) | S |  |
| patch-apply | Apply Patch | jsdiff (BSD-3) | S |  |
| code-highlight | Syntax Highlighter → HTML | shiki (MIT), JS regex engine | M |  |
| code-image | Code Snippet Image | shiki (MIT) + canvas | M | +social |
| mermaid | Mermaid Diagram Editor | mermaid (MIT) | M | +design |
| graphviz | Graphviz DOT Viewer | @viz-js/viz (MIT; Graphviz EPL-1.0, approved ⚠L6) | M |  |
| openapi-view | OpenAPI / Swagger Viewer | own renderer over yaml (ISC) | L |  |
| html-preview | HTML & CSS Live Preview | sandboxed `srcdoc` iframe; user JS cannot run (our CSP) ⚠ | S |  |
| intl-playground | Intl Format Playground | native `Intl` | S |  |
| date-format | Date Format Token Tester | own (strftime, Unicode TR35) | S |  |
| iso-duration | ISO 8601 Duration Calculator | own | S |  |
| css-specificity | CSS Specificity Calculator | own | S | +design |

## Images (40)

| id | Tool | Approach · library (license) | D | Notes |
|---|---|---|---|---|
| image-filters | Adjust & Filter (brightness, contrast, saturation, presets) | canvas + own WebGL shaders | M |  |
| image-batch | Batch Image Processor (resize → convert → compress → rename) | jSquash; fflate (MIT) ZIP out | M | +files |
| screenshot-beautify | Screenshot Beautifier (padding, background, frame, shadow) | canvas; original simple device frames | M | +social |
| image-metadata-edit | Image Metadata Editor | piexifjs (MIT) for JPEG; own for PNG text chunks | M |  |
| image-watermark | Watermark Images | canvas; text or logo, tile, batch | M |  |
| image-annotate | Annotate Image (arrows, boxes, text, highlight, blur) | own canvas editor | M |  |
| image-editor | Image Editor (layers-lite: crop, adjust, text, draw) | own canvas/WebGL | L |  |
| svg-optimize | SVG Optimizer | svgo (MIT) | S | +design |
| svg-to-png | SVG → PNG / JPEG / WebP | native canvas at chosen scale | S | +design |
| image-trace | Image → SVG (trace) | imagetracerjs (Unlicense) | M | +design |
| favicon | Favicon & App Icon Generator | jSquash + own ICO writer; web manifest snippet | M | +design |
| image-collage | Collage & Grid Maker | canvas | M | +social |
| image-stitch | Stitch Images (horizontal / vertical) | canvas | S |  |
| image-split | Split Image into Grid / Tiles | canvas; fflate ZIP | S | +social |
| image-border | Border, Padding & Rounded Corners | canvas | S |  |
| image-transparent | Make Background Transparent (color key) | own flood/threshold | M |  |
| background-remove | Background Remover (AI, on-device) | ORT (MIT) + U²-Net/IS-Net Apache-2.0 weights ⚠L7 | XL | model size |
| image-upscale | Image Upscaler 2× (AI, on-device) | ORT + Real-ESRGAN-x2 compact (BSD-3) ⚠ slow on CPU | XL |  |
| image-compare | Image Diff (pixel compare) | pixelmatch (ISC) | M |  |
| image-replace-color | Replace Color | own | S | +design |
| image-dither | Dither, Posterize & Halftone | own | S | +design |
| image-ascii | Image → ASCII Art | own | S | +text |
| image-perspective | Perspective Correction (4-point) | own homography | M |  |
| image-dpi | Change Image DPI (no resampling) | own JFIF/pHYs writer | S |  |
| image-info | Image Info & Histogram | native + own | S |  |
| image-duplicates | Duplicate & Similar Image Finder | own perceptual hash (dHash) | M | +files |
| gif-make | Images → GIF | gifenc (MIT) | M | +media |
| gif-split | GIF → Frames | gifuct-js (MIT) | S | +media |
| gif-optimize | GIF Resize & Optimize | gifuct-js + gifenc | M | +media |
| sprite-sheet | Sprite Sheet Packer | own packer + CSS/JSON output | M | +design |
| placeholder-image | Placeholder Image Generator | canvas/SVG | S | +design |
| blurhash | BlurHash / ThumbHash / LQIP Generator | blurhash (MIT), thumbhash (MIT) | S |  |
| srcset | Responsive Image Set Generator | jSquash + srcset/`<picture>` HTML | M |  |
| passport-photo | Passport & ID Photo Maker (with print sheet) | canvas; size presets per country | M |  |
| image-ocr | Image to Text (OCR) | tesseract.js (Apache-2.0), self-hosted tessdata_fast | L | +text ⚠ quality |
| raw-preview | RAW Photo Preview Extractor (DNG/CR2/NEF/ARW) | own TIFF/IFD parser to pull embedded JPEG; full RAW decode (LibRaw, LGPL) excluded | M |  |
| heic-convert | HEIC → JPEG / PNG | native (Safari), else libheif WASM (LGPL-3.0, approved ⚠L3) | L |  |
| image-pixelate | Pixel Art Converter | own palette quantize | S | +design |
| photo-print | Photo Print Layout (multiple photos per sheet) | canvas → PDF via pdf-lib | M | +pdf |
| meme | Meme Maker | canvas, original layout; user's own images only | M | +social |

## PDF (33)

| id | Tool | Approach · library (license) | D | Notes |
|---|---|---|---|---|
| pdf-compress | Compress PDF | qpdf (object streams) + image recompression via jSquash ⚠ results vary | L |  |
| pdf-view | PDF Viewer | pdf.js (Apache-2.0) | M |  |
| pdf-to-images | PDF → Images (PNG/JPEG/WebP) | pdf.js render + jSquash | S | +images |
| pdf-extract-images | Extract Embedded Images | pdf-lib low-level object walk | M | +images |
| pdf-ocr | Make PDF Searchable (OCR) | tesseract.js + invisible text layer via pdf-lib | XL | ⚠ slow |
| pdf-sign | Sign PDF (draw/type/image signature) | pdf-lib; visual signature, not a certificate signature — stated | M |  |
| pdf-signature-inspect | PDF Signature Inspector | pkijs (BSD-3) PKCS#7 parse; integrity check, trust chain shown as unverified | L |  |
| pdf-fill | Fill PDF Forms | pdf-lib AcroForm | M |  |
| pdf-flatten | Flatten Forms | pdf-lib | S |  |
| pdf-watermark | Watermark & Stamp PDF | pdf-lib | M |  |
| pdf-page-numbers | Page Numbers, Headers & Footers | pdf-lib | S |  |
| pdf-metadata | Edit / Remove PDF Metadata | pdf-lib (Info dict + XMP) | S | +privacy |
| pdf-protect | Password-Protect PDF | qpdf WASM (Apache-2.0) | M | +privacy |
| pdf-unlock | Remove PDF Password (you know it) | qpdf WASM | M |  |
| pdf-edit | PDF Editor (add text, images, shapes, whiteout, annotations) | pdf.js render + pdf-lib write; overlay editing only ⚠ | L |  |
| pdf-redact | Redact PDF (true removal) | pdf.js render affected pages → rasterize regions → rebuild with pdf-lib | L | +privacy |
| pdf-crop | Crop PDF Pages | pdf-lib CropBox/MediaBox | M |  |
| pdf-resize | Resize Pages (A4 ↔ Letter, scale) | pdf-lib embed-page | S |  |
| pdf-nup | N-up (pages per sheet) | pdf-lib embed-page | M |  |
| pdf-booklet | Booklet Imposition | pdf-lib | M |  |
| pdf-grayscale | Convert PDF to Grayscale | content-stream colour operator rewrite; raster fallback ⚠ | L |  |
| pdf-invert | Dark-Mode / Inverted PDF | pdf.js render → raster PDF ⚠ lossy, text not selectable | M |  |
| pdf-compare | Compare PDFs (visual + text) | pdf.js + pixelmatch + jsdiff | M |  |
| md-to-pdf | Markdown / Text → PDF | markdown-it (MIT) + print stylesheet → browser "Save as PDF"; plain-text direct via pdf-lib | M | +text |
| pdf-tables | PDF Tables → CSV | pdf.js text positions + own column detection ⚠ heuristic | L | +data |
| pdf-outline | Bookmarks / Outline Editor | pdf-lib low-level | M |  |
| pdf-attachments | PDF Attachments (extract / add) | pdf-lib | M |  |
| pdf-info | PDF Inspector (version, fonts, encryption, page sizes) | pdf.js + pdf-lib | S |  |
| pdf-interleave | Interleave Scans (odd + even) | pdf-lib | S |  |
| pdf-remove-blank | Remove Blank Pages | pdf.js render + own blank detection | M |  |
| pdf-split-spreads | Split Double-Page Scans | pdf-lib CropBox per half | S |  |
| pdf-repair | Repair PDF | qpdf WASM ⚠ partial | M |  |
| pdf-scan | Scan to PDF (camera) | getUserMedia + own edge detect/perspective + pdf-lib | L | +images |

## Text (28)

| id | Tool | Approach · library (license) | D | Notes |
|---|---|---|---|---|
| markdown-editor | Markdown Editor (live preview, export HTML) | markdown-it (MIT) + DOMPurify (Apache-2.0 option); CodeMirror 6 | M |  |
| lorem | Lorem Ipsum & Placeholder Text | own; Latin + script-aware fillers labelled as nonsense | S |  |
| sort-lines | Sort Lines (alpha, natural, length, reverse, shuffle) | `Intl.Collator` | S |  |
| filter-lines | Filter Lines (contains / regex / empty) | own | S |  |
| line-prefix | Add Prefix, Suffix & Line Numbers | own | S |  |
| join-split | Join & Split Lines (delimiters) | own | S |  |
| text-split | Text Splitter (by chars/words/size; thread mode) | `Intl.Segmenter` | S | +social |
| text-wrap | Wrap / Unwrap Text | own; grapheme-aware | S |  |
| line-endings | Line Endings & Indentation (CRLF/LF, tabs/spaces) | own | S | +developer |
| slugify | Slug Generator | own + transliteration tables | S | +developer |
| readability | Readability Score | own (Flesch etc.) ⚠ English-only formulas, stated | S |  |
| word-frequency | Word Frequency & Keyword Density | `Intl.Segmenter` | S |  |
| tts | Text to Speech (on-device voices) | native speechSynthesis, `localService` voices only ⚠ | M | +media |
| spell-check | Spell Checker | nspell (MIT) + permissive dictionaries only ⚠L11 | M |  |
| markdown-table | Markdown Table Generator | own | S | +developer |
| markdown-toc | Markdown TOC Generator | markdown-it | S |  |
| html-to-text | HTML → Plain Text | native DOMParser | S |  |
| ascii-art | ASCII Art Text (FIGlet) | figlet (MIT); only fonts with permissive licenses | S | +social |
| char-map | Unicode Character Search | own index from UCD (Unicode license) | M |  |
| emoji-search | Emoji Search (localized names) | emojibase-data (MIT, CLDR names) | M | +social |
| transliterate | Transliterate (Devanagari ↔ Latin, Pinyin, Arabic ↔ Latin) | @indic-transliteration/sanscript (MIT), pinyin-pro (MIT), own Arabic table | M |  |
| zh-convert | Chinese Simplified ↔ Traditional | opencc-js (MIT + Apache-2.0) | S |  |
| ciphers | Classic Ciphers (ROT13, Caesar, Vigenère, Atbash) | own | S | +privacy |
| mail-merge | Mail Merge (CSV + template → texts) | papaparse (MIT) | M | +data, +business |
| notepad | Notepad (local autosave, multiple notes) | IndexedDB | S |  |
| text-repeat | Repeat Text | own | S |  |
| list-compare | Compare Two Lists (union, intersection, difference) | own | S | +data |
| typing-test | Typing Speed Test | own; text in current language | S | +utilities |

## Utilities (36)

| id | Tool | Approach · library (license) | D | Notes |
|---|---|---|---|---|
| code-scan | QR & Barcode Scanner (camera or image) | zxing-wasm (MIT) | M |  |
| barcode | Barcode Generator (EAN, UPC, Code 128, DataMatrix, PDF417…) | bwip-js (MIT) | M | +business |
| calculator | Scientific Calculator | mathjs (Apache-2.0), expression mode, history | M |  |
| age | Age Calculator | own | S |  |
| timezone | Time Zone Converter & Meeting Planner | native `Intl` time zones | M |  |
| time-calc | Time Calculator (add/subtract durations) | own | S |  |
| timer | Timer, Stopwatch & Pomodoro | native; Wake Lock where available | S |  |
| calendar | Calendar & Week Number | `Intl`; ISO weeks | S |  |
| body-metrics | BMI / BMR Calculator | own; "not medical advice" | S |  |
| tip-split | Tip & Bill Splitter | own | S | +business |
| fraction | Fraction Calculator | own BigInt rationals | S |  |
| number-theory | Primes, Factors, GCD & LCM | own BigInt | S |  |
| equation-solve | Equation Solver | nerdamer (Apache-2.0) | M |  |
| graph-plot | Function Graph Plotter | function-plot (MIT) | M |  |
| matrix | Matrix Calculator | mathjs | S |  |
| random | Random Number, Dice & Coin | `crypto.getRandomValues` | S |  |
| random-picker | Random Picker & Team Generator | `crypto.getRandomValues` | S |  |
| roman | Roman Numeral Converter | own | S |  |
| number-words | Number to Words (en, hi, es, ar, zh) | own per-locale rules ⚠ per-language review | M | +business |
| morse | Morse Code Translator (with audio) | own + Web Audio | S |  |
| nato | NATO Phonetic Alphabet | own | S |  |
| recipe-scale | Recipe Scaler & Cooking Converter | own density table | S |  |
| fuel-cost | Trip Fuel Cost | own | S |  |
| energy-cost | Electricity Cost Calculator | own | S |  |
| ohms-law | Ohm's Law Calculator | own | S |  |
| resistor | Resistor Color Code | own | S |  |
| shoe-size | Shoe Size Converter | own table ⚠ brand variance stated | S |  |
| data-transfer | Download Time Calculator | own | S | +developer |
| sun-times | Sunrise, Sunset & Day Length (enter coordinates) | suncalc (BSD-2) | S |  |
| isbn | ISBN Validator & Converter | own | S |  |
| statistics | Statistics Calculator (mean, median, σ, regression) | own | S | +data |
| screen-test | Screen Test (dead pixels, uniformity) | native fullscreen | S |  |
| media-test | Webcam & Microphone Test | getUserMedia, local only | S | +media |
| ruler-print | Printable Ruler & Graph Paper | SVG → print/PDF | S |  |
| countdown | Countdown to Date | own | S |  |
| grade-calc | Weighted Grade / GPA Calculator | own; scales user-defined ⚠ | S |  |

## Design (29)

| id | Tool | Approach · library (license) | D | Notes |
|---|---|---|---|---|
| contrast | Contrast Checker (WCAG 2.2; APCA informational) | culori + own | S | +accessibility |
| palette-generate | Palette Generator (harmonies, OKLCH) | culori | M |  |
| palette-from-image | Palette from Image | own k-means in worker | S | +images |
| tints-shades | Tints & Shades / Tailwind-style Scale | culori; CSS vars, Tailwind, JSON export | S |  |
| gradient | CSS Gradient Generator (linear, radial, conic, OKLCH interpolation) | own | S |  |
| shadow | Box & Text Shadow Generator | own | S |  |
| border-radius | Border Radius & Blob Shape | own | S |  |
| clip-path | CSS Clip-Path Editor | own | M |  |
| cubic-bezier | Easing / Cubic-Bezier Editor | own | S |  |
| css-animation | CSS Keyframe Animation Builder | own | M |  |
| type-scale | Type Scale Generator | own; `clamp()` output | S |  |
| fluid-clamp | Fluid Size (clamp) Calculator | own | S |  |
| css-units | px ↔ rem ↔ em ↔ vw Converter | own | S | +developer |
| aspect-ratio | Aspect Ratio Calculator | own | S | +images, +social |
| ppi | Screen PPI / DPI Calculator | own | S |  |
| grid-gen | CSS Grid Generator | own | M | +developer |
| flexbox | Flexbox Playground | own | M | +developer |
| design-tokens | Design Tokens Converter (JSON → CSS vars, Tailwind, SCSS) | own; W3C DTCG format | M | +developer |
| color-mix | Color Mixer (OKLCH / sRGB) | culori | S |  |
| contrast-matrix | Palette Contrast Matrix | culori | S |  |
| colorblind-sim | Color Blindness Simulator (image or palette) | own matrices (Machado 2009) | S | +images |
| css-filter | CSS Filter & Blend-Mode Playground | own | S |  |
| font-view | Font Viewer & Glyph Inspector | opentype.js (MIT) | M | +files |
| font-convert | Font Converter (TTF/OTF ↔ WOFF/WOFF2) | wawoff2 (MIT) | M |  |
| font-subset | Font Subsetter | harfbuzzjs (MIT) | M | +developer |
| svg-path | SVG Path Editor | own | M |  |
| pattern | SVG Pattern & Background Generator | own | M |  |
| wave-blob | Wave & Blob SVG Generator | own | S |  |
| mesh-gradient | Mesh Gradient Generator | own WebGL → PNG/CSS | M |  |

## Media (36)

| id | Tool | Approach · library (license) | D | Notes |
|---|---|---|---|---|
| video-trim | Trim Video | Mediabunny (MPL-2.0); stream-copy at keyframes, re-encode via WebCodecs for exact cuts | M |  |
| video-compress | Compress Video | WebCodecs + Mediabunny ⚠ codec support varies (L1) | L |  |
| video-convert | Convert Video (MP4, WebM, MOV, MKV; no AVI/WMV/FLV) | WebCodecs + Mediabunny ⚠L1 | L |  |
| video-to-gif | Video → GIF | Mediabunny decode + gifenc (MIT) | M | +images |
| video-frames | Extract Frames & Thumbnails | Mediabunny + canvas | M | +images |
| video-crop-resize | Crop & Resize Video (incl. 9:16, 1:1 presets) | WebCodecs + Mediabunny | L | +social |
| video-rotate | Rotate Video (metadata, no re-encode) | Mediabunny | S |  |
| video-mute | Remove Audio from Video | Mediabunny stream copy | S |  |
| extract-audio | Extract Audio from Video | Mediabunny; copy track or re-encode (MP3 via LAME, LGPL, approved ⚠L2) | M |  |
| video-merge | Join Videos | Mediabunny; re-encode if parameters differ | L |  |
| video-speed | Change Video Speed | WebCodecs re-encode | L |  |
| video-add-audio | Add / Replace Audio Track | Mediabunny | M |  |
| video-subtitles | Burn In Subtitles | canvas render + WebCodecs | L |  |
| video-info | Media Info (codecs, bitrate, streams) | Mediabunny metadata | S | +files |
| images-to-video | Images → Video (slideshow) | canvas + WebCodecs | L | +social |
| gif-to-video | GIF → MP4 / WebM | gifuct-js + WebCodecs | M |  |
| screen-record | Screen & Webcam Recorder | getDisplayMedia/getUserMedia + MediaRecorder | M |  |
| audio-record | Voice Recorder | MediaRecorder | S |  |
| audio-trim | Trim Audio (fade in/out) | Web Audio decode + own WAV/FLAC/Opus encode | M |  |
| audio-convert | Convert Audio (WAV, FLAC, Opus, AAC, MP3) | WebCodecs + own WAV + libflac.js (BSD/MIT) + LAME WASM (LGPL, approved ⚠L2) | M |  |
| audio-merge | Join Audio Files | Web Audio + encoders | M |  |
| audio-volume | Volume & Normalize (peak / LUFS) | own loudness meter (EBU R128) | M |  |
| audio-speed | Change Speed & Pitch | own WSOLA (soundtouch is LGPL ⚠L5) | M |  |
| audio-reverse | Reverse Audio | Web Audio | S |  |
| audio-denoise | Reduce Background Noise | @shiguredo/rnnoise-wasm (Apache-2.0; RNNoise BSD-3) | L |  |
| spectrogram | Spectrogram & Frequency Analyzer | own FFT in worker | M |  |
| waveform | Waveform Image Generator | Web Audio + canvas/SVG | S | +social |
| audio-tags | Audio Tag Editor (ID3, Vorbis) | music-metadata (MIT) read; browser-id3-writer (MIT) | M | +privacy |
| bpm | BPM Detector | web-audio-beat-detector (MIT) | M |  |
| tone | Tone & Noise Generator (sine…, white/pink/brown) | Web Audio | S |  |
| metronome | Metronome | Web Audio scheduler | S |  |
| tuner | Instrument Tuner | own pitch detection (YIN) | M |  |
| sound-meter | Sound Level Meter (uncalibrated) | Web Audio ⚠ uncalibrated, stated | S |  |
| subtitle-convert | Subtitle Converter (SRT, VTT, ASS) | own parsers | S | +text |
| subtitle-edit | Subtitle Editor (shift, sync, edit) | own | M | +text |
| speech-to-text | Speech to Text (on-device Whisper) | @huggingface/transformers (Apache-2.0) + whisper-tiny/base (MIT) ⚠ large download | XL | +text |

## Data (23)

| id | Tool | Approach · library (license) | D | Notes |
|---|---|---|---|---|
| csv-studio | CSV Studio (view, sort, filter, edit, large files) | papaparse (MIT) streaming + virtualized grid | L |  |
| spreadsheet-convert | Spreadsheet Converter (XLSX, ODS, CSV, JSON) | SheetJS CE (Apache-2.0, vendored) | M |  |
| csv-clean | CSV Cleaner (trim, normalize, fix encodings, empty rows) | papaparse + own | M |  |
| find-duplicates | Find Duplicate Rows (exact & fuzzy) | own; worker | M |  |
| csv-join | Join / Merge CSVs (VLOOKUP-style) | own | M |  |
| csv-split | Split CSV (by rows or column value) | papaparse + fflate ZIP | S | +files |
| csv-table | CSV → Markdown / HTML Table | own | S | +text |
| chart-maker | Chart Maker (bar, line, area, pie, scatter → PNG/SVG) | uPlot (MIT) + own SVG for pie/bar | M |  |
| pivot | Pivot Table | own; worker | M |  |
| data-profile | Data Profiler (types, nulls, distributions) | own; worker | M |  |
| csv-query | Query CSV with SQL | sql.js (MIT) (DuckDB-wasm too large for 25 MiB file limit) | M |  |
| sqlite-view | SQLite File Viewer | sql.js | M | +developer |
| jsonl | JSON Lines Tools (convert, validate, filter) | own streaming | S | +developer |
| xml-csv | XML → CSV | fast-xml-parser (MIT) | S |  |
| parquet-view | Parquet Viewer → CSV | hyparquet (MIT) | M |  |
| mock-data | Mock Data Generator (CSV/JSON/SQL) | @faker-js/faker (MIT), locale-aware | M | +developer |
| csv-diff | Compare Two CSVs | own keyed diff | M |  |
| geo-view | GeoJSON / GPX / KML Viewer & Converter | @tmcw/togeojson (BSD-2); no basemap ⚠ | M |  |
| html-table-csv | HTML Table → CSV | native DOMParser | S |  |
| ics-view | Calendar (.ics) Viewer & Converter | ical.js (MPL-2.0) | S |  |
| vcard | vCard ↔ CSV | own parser | S | +business |
| data-anonymize | Data Anonymizer (mask, hash, fake columns) | own + faker | M | +privacy |
| xlsx-merge | Merge Spreadsheet Sheets / Files | SheetJS CE | M |  |

## Privacy (13)

| id | Tool | Approach · library (license) | D | Notes |
|---|---|---|---|---|
| password-strength | Password Strength Checker | @zxcvbn-ts/core (MIT); runs offline, nothing stored | S |  |
| image-redact | Redact Image (blur, pixelate, solid boxes) | canvas; output re-encoded so originals can't be recovered | M | +images |
| face-blur | Auto Face Blur | @mediapipe/tasks-vision (Apache-2.0) BlazeFace model; manual review ⚠ | L | +images |
| encrypt | Encrypt & Decrypt Files and Text (AES-GCM + Argon2id) | WebCrypto + hash-wasm (MIT); documented format | M | +files |
| secret-scan | Secret Scanner (leaked keys in text/files) | own rule set (gitleaks-style patterns, own implementation) | M | +developer |
| stego | Hide Text in Image (LSB steganography) | own; PNG only | M | +images |
| zero-width | Zero-Width Text Hider & Detector | own | S | +text |
| totp | TOTP / 2FA Code Generator | otpauth (MIT); warning about keeping secrets local | S |  |
| doc-metadata | Document Metadata Cleaner (PDF, DOCX/XLSX/PPTX, audio) | pdf-lib, fflate (Office docProps), browser-id3-writer | M | +files |
| encrypted-note | Encrypted Note File (self-decrypting HTML) | WebCrypto; output HTML has its own strict CSP | M |  |
| fingerprint | What Websites Can See (fingerprint inspector) | native feature probes, nothing sent | S | +developer |
| email-headers | Email Header Analyzer | own parser (Received hops, SPF/DKIM/DMARC results) | M | +developer |
| url-clean | URL Tracking Remover | own param list (utm, fbclid, gclid…) | S | +social |

## Social (9)

| id | Tool | Approach · library (license) | D | Notes |
|---|---|---|---|---|
| social-resize | Social Image Sizer (presets for major platforms, smart crop, safe-zones) | canvas; own preset table, reviewed quarterly | M | one tool, many presets |
| fancy-text | Fancy Unicode Text (bold, italic, script, upside-down) | own mapping; a11y warning shown | S | +text |
| profile-picture | Profile Picture Maker (circle, ring, background) | canvas | S | +images |
| quote-card | Quote / Text-to-Image Card | canvas + self-hosted fonts | M | +design |
| carousel-split | Carousel Splitter (panorama → slides) | canvas | S | +images |
| og-image | Open Graph Image Maker | canvas/SVG templates | M | +design |
| link-page | Link-in-Bio Page Builder (exports a static HTML file) | own templates | M |  |
| audiogram | Audiogram Maker (waveform video) | Web Audio + canvas + WebCodecs | L | +media |
| content-calendar | Content Calendar Planner (local, ICS/CSV export) | IndexedDB | M | +business |

## Business (19)

| id | Tool | Approach · library (license) | D | Notes |
|---|---|---|---|---|
| invoice | Invoice, Quote & Receipt Maker (PDF, saved locally) | pdf-lib; neutral original templates; `Intl` currency | L |  |
| break-even | Break-Even Calculator | own + chart | S |  |
| compound | Compound Interest & Savings Goal | own | S |  |
| discount | Discount & Sale Price Calculator | own | S | +utilities |
| roi | ROI & CAGR Calculator | own | S |  |
| npv-irr | NPV & IRR Calculator | own | S |  |
| salary | Salary ↔ Hourly Converter | own | S |  |
| timesheet | Timesheet & Hours Calculator | own | S |  |
| business-days | Business Days Calculator (custom holidays) | own | S | +utilities |
| unit-economics | Unit Economics (CAC, LTV, payback) | own | S |  |
| runway | Startup Runway & Burn | own | S |  |
| depreciation | Depreciation Calculator (straight-line, declining) | own | S |  |
| inflation | Inflation Calculator (custom rate) | own ⚠ no bundled CPI data | S |  |
| iban | IBAN Validator | own (ISO 13616 checksum + country lengths) | S |  |
| card-check | Card Number Validator (Luhn, network) | own; nothing stored or sent | S | +privacy |
| vat-number | VAT Number Format Checker | own regexes ⚠ format only, no VIES lookup | S |  |
| business-card | Business Card & Letterhead Maker (print PDF) | pdf-lib | M | +design |
| expense-split | Group Expense Splitter | own; settle-up minimization | S | +utilities |
| meeting-cost | Meeting Cost Calculator | own | S |  |

## Files (14)

| id | Tool | Approach · library (license) | D | Notes |
|---|---|---|---|---|
| zip-create | Create ZIP / TAR.GZ (optional AES password) | fflate (MIT); @zip.js/zip.js (BSD-3) for AES | M |  |
| archive-extract | Extract Archives (ZIP, 7z, RAR, TAR, GZ…) | libarchive.js (MIT; libarchive BSD-2) | M |  |
| file-inspect | File Inspector (true type, size, hashes, entropy) | file-type (MIT) + hash-wasm | S | +developer |
| hex-view | Hex Viewer & Editor | own virtualized | M | +developer |
| file-split | Split & Join Files | own streaming | S |  |
| bulk-rename | Bulk Rename (patterns, numbering; ZIP or in-place) | File System Access API (Chromium) ⚠ fallback ZIP | M |  |
| file-compare | Compare Two Files (identical? byte diff) | hash-wasm + own | S |  |
| folder-size | Folder Size Analyzer (treemap) | `webkitdirectory` input | M |  |
| duplicate-files | Duplicate File Finder | hash-wasm streaming | M |  |
| email-view | Email File Viewer (.eml, .msg) | postal-mime (MIT-0), @kenjiuno/msgreader (Apache-2.0); remote images blocked | S | +privacy |
| epub-view | EPUB Reader | epubjs (BSD-2) | M |  |
| docx-view | DOCX Viewer | docx-preview (Apache-2.0) ⚠ fidelity varies | M |  |
| docx-text | DOCX → Text / Markdown | mammoth (BSD-2) | S | +text |
| compress-file | Gzip / Brotli / Zstd Compress & Decompress | fflate, brotli-wasm (Apache-2.0), @bokuweb/zstd-wasm (MIT) | S | +developer |
---

## Counts

| Category | Planned |
|---|---|
| Developer | 73 |
| Images | 40 |
| PDF | 33 |
| Text | 28 |
| Utilities | 36 |
| Design | 29 |
| Media | 36 |
| Data | 23 |
| Privacy | 13 |
| Social | 9 |
| Business | 19 |
| Files | 14 |
| **Total** | **353** |

## Not separate tools

Requests that are folded into another tool, or left out on purpose (see `docs/risks.md` §2).

| id | Request | Category | Instead |
|---|---|---|---|
| image-circle | Circle / Shape Avatar Crop | Images | Merged into `image-crop` |
| image-color-count | Dominant Colors | Images | See `palette-from-image` (Design) |
| pdf-reverse | Reverse Page Order | PDF | Merged into `pdf-organize` |
| pdf-rotate | Rotate PDF | PDF | Merged into `pdf-organize` |
| text-template | Text templates | Text | Merged into `mail-merge` |
| string-inspect | String Length Inspector (graphemes, code units, bytes) | Text | Part of `word-count` |
| upside-down | Upside-down text | Text | Merged into `fancy-text` (Social) |
| leap-day | Leap year check | Utilities | Merged into `calendar` |
| currency | Currency Converter | Utilities | Excluded: needs live rates (network) |
| color-names | Color names | Design | Merged into `color-picker` |
| glassmorphism | Glassmorphism generator | Design | Merged into `shadow` + `css-filter` |
| csv-transpose | Transpose CSV | Data | Merged into `csv-studio` |
| json-excel | JSON ⇄ Excel | Data | Merged into `spreadsheet-convert` |
| tsv | TSV tools | Data | Delimiter option in all CSV tools |
| pgp | PGP Encrypt / Decrypt / Sign | Privacy | Needs openpgp, which is LGPL ⚠L4; deferred, add if requested |
| shred | Secure File Delete | Privacy | Excluded: browsers cannot overwrite files |
| post-mockup | Fake post / tweet mockups | Social | Excluded: impersonation risk |

## Folded into other tools

- Unit converter families (length, weight, temperature, data size…) → `unit-convert`
- Instagram/X/LinkedIn/YouTube/Facebook sizes, banners, story covers → `social-resize`
- Rotate / delete / reorder / reverse PDF pages → `pdf-organize`
- Header + footer + page numbers → `pdf-page-numbers`
- Compress to target size → `image-compress` mode
- JSON minify → `json-format`; CSS minify → `css-format`
- Checksum verify → `hash-generate` compare mode
- Text encrypt + file encrypt → `encrypt`
- Webcam recorder → `screen-record`
- Mortgage → `loan`; CAGR → `roi`; markup → `margin`; savings goal → `compound`
- Barcode scan → `code-scan`; ICO convert/app icons → `favicon`
- Thread splitter → `text-split` thread mode; character counter per platform → `caption-format`
