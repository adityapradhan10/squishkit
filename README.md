# SquishKit

Free, open-source tools for images, PDFs, text, code, data and everyday tasks. Everything runs in your browser, so your files never leave your device.

**[squishkit.site](https://squishkit.site)** · 55 tools · 5 languages · MIT licensed

## Your files stay on your device

Every tool runs in your browser tab. There is no server that receives files, no account, no
analytics and no cloud AI. This is enforced, not just promised:

- A Content Security Policy (sent as a header and as a per-page `<meta>` tag) only lets pages
  talk to their own origin, so a request to anywhere else is blocked by the browser.
- Every end-to-end test runs under a network guard that fails on any request to another
  origin, any upload-style (non-GET) request and any WebSocket, including from popups and the
  service worker.
- Each build is scanned for code that could contact another site.
- Fonts, WebAssembly codecs and workers are self-hosted. After a page is visited once, it
  works offline.

Heavy work (image codecs, PDF processing) runs in Web Workers, and each tool page loads only
that tool's code.

## Tools

### Images

- [Compress images](https://squishkit.site/en/image-compress/): Make JPEG, PNG, WebP and AVIF files smaller
- [Crop image](https://squishkit.site/en/image-crop/): Crop a photo freely, to a fixed ratio, or to a circle or rounded shape
- [Image metadata viewer](https://squishkit.site/en/image-metadata-view/): See the EXIF, GPS, IPTC and XMP data hidden in a photo, including where it was taken
- [Resize & convert images](https://squishkit.site/en/image-resize/): Change size or format: JPEG, PNG, WebP, AVIF
- [Rotate, flip & straighten images](https://squishkit.site/en/image-rotate/): Turn photos by 90°, mirror them, or level a tilted horizon
- [Remove photo metadata](https://squishkit.site/en/image-strip-metadata/): Strip GPS location, camera and other hidden data from photos

### PDF

- [Images to PDF](https://squishkit.site/en/images-to-pdf/): Turn photos, scans and screenshots into one PDF, one image per page
- [PDF to text](https://squishkit.site/en/pdf-extract-text/): Copy all the text out of a PDF, page by page, in any language
- [Merge PDFs](https://squishkit.site/en/pdf-merge/): Join several PDF files into one, in any order
- [Organize PDF pages](https://squishkit.site/en/pdf-organize/): Reorder, rotate, delete and add blank pages in a PDF
- [Split PDF](https://squishkit.site/en/pdf-split/): Extract pages or split a PDF into several files

### Developer

- [Base64 encode & decode](https://squishkit.site/en/base64/): Text or files to Base64 and back, standard or URL-safe
- [Cron expression explainer](https://squishkit.site/en/cron/): Read a cron schedule in plain words and see its next run times in any time zone
- [.gitignore generator](https://squishkit.site/en/gitignore/): Build a .gitignore from GitHub’s official templates for your languages, frameworks, editors and OS
- [Hash generator & checksum checker](https://squishkit.site/en/hash-generate/): MD5, SHA-1, SHA-256, SHA-512, SHA-3, BLAKE3, CRC32 and xxHash of text or any file
- [JSON diff](https://squishkit.site/en/json-diff/): Compare two JSON documents by meaning: what was added, removed or changed, with paths
- [JSON formatter & validator](https://squishkit.site/en/json-format/): Pretty-print, minify, sort keys and find errors
- [JSON to types](https://squishkit.site/en/json-to-types/): Generate TypeScript, Zod, Go, Rust or Python types from a JSON sample
- [JSON ⇄ YAML converter](https://squishkit.site/en/json-yaml/): Turn JSON into YAML and YAML into JSON, with errors pointed to the line
- [JWT decoder](https://squishkit.site/en/jwt-decode/): Read a JSON Web Token’s header, claims and expiry
- [Number base converter](https://squishkit.site/en/number-base/): Binary, octal, decimal, hex and any base from 2 to 36
- [Regex tester](https://squishkit.site/en/regex-test/): Test a regular expression: matches highlighted, groups listed, replace preview
- [SQL formatter](https://squishkit.site/en/sql-format/): Pretty-print SQL for PostgreSQL, MySQL, SQL Server, SQLite, BigQuery and more
- [Unix timestamp converter](https://squishkit.site/en/timestamp/): Epoch seconds or milliseconds to dates and back, in any time zone
- [URL encode & decode](https://squishkit.site/en/url-encode/): Percent-encode text for URLs, or decode %20-style text
- [URL parser & query editor](https://squishkit.site/en/url-parse/): Split a URL into its parts, decode it, and edit or clean its query parameters
- [UUID & ULID generator](https://squishkit.site/en/uuid-generator/): Random UUID v4, time-ordered UUID v7 and ULID
- [YAML validator & formatter](https://squishkit.site/en/yaml-format/): Check YAML for mistakes and tidy its indentation, keeping comments and anchors

### Text

- [Case converter](https://squishkit.site/en/case-convert/): UPPER, lower, Title, Sentence, camelCase, snake_case and more
- [Remove duplicate lines](https://squishkit.site/en/dedupe-lines/): Keep each line once, or find the ones that repeat
- [Find & replace](https://squishkit.site/en/find-replace/): Replace text with several rules, plain or regex
- [Markdown ⇄ HTML converter](https://squishkit.site/en/markdown-html/): Turn Markdown into clean HTML with a live preview, or HTML back into Markdown
- [Text cleaner](https://squishkit.site/en/text-clean/): Fix spaces, line breaks, smart quotes and hidden characters
- [Text compare (diff)](https://squishkit.site/en/text-diff/): See what changed between two texts
- [Extract emails, links & more](https://squishkit.site/en/text-extract/): Pull emails, URLs, phone numbers, numbers, hashtags and @mentions from text
- [Word & character counter](https://squishkit.site/en/word-count/): Words, characters, sentences and reading time

### Utilities

- [Date calculator](https://squishkit.site/en/date-diff/): Days between two dates, or add and subtract days, weeks, months and years
- [Percentage calculator](https://squishkit.site/en/percentage/): X% of Y, what percent, percentage change, add or remove a percentage
- [QR code generator](https://squishkit.site/en/qr-generate/): QR codes for links, text, Wi-Fi, contacts, email and phone numbers, as SVG or PNG
- [Unit converter](https://squishkit.site/en/unit-convert/): Length, weight, volume, area, temperature, speed, pressure, energy, data and more

### Design

- [Color picker & converter](https://squishkit.site/en/color-picker/): Convert a color between HEX, RGB, HSL, HWB, OKLCH, LAB and more; pick from screen

### Audio & video

- [Convert audio](https://squishkit.site/en/audio-convert/): Turn M4A, OGG, FLAC, WAV and other audio files into MP3, WAV, FLAC, Opus or AAC, many at once
- [Extract audio from video](https://squishkit.site/en/extract-audio/): Save the sound of an MP4, MOV, WebM or MKV video as its own file, unchanged or as MP3, WAV, AAC or Opus
- [Compress video](https://squishkit.site/en/video-compress/): Make an MP4, MOV, WebM or MKV video small enough to send, by quality or to a size you choose
- [Convert video](https://squishkit.site/en/video-convert/): Turn a MOV, MKV, WebM or MP4 video into MP4, WebM, MOV or MKV, without quality loss where possible
- [Trim video](https://squishkit.site/en/video-trim/): Cut a clip out of an MP4, MOV, WebM or MKV video, fast or to the exact frame

### Data

- [CSV ⇄ JSON converter](https://squishkit.site/en/csv-json/): Turn CSV into JSON and JSON into CSV, with nested objects flattened and rebuilt
- [CSV to SQL converter](https://squishkit.site/en/csv-sql/): Turn a CSV file into CREATE TABLE and INSERT statements for PostgreSQL, MySQL, SQLite or SQL Server

### Privacy

- [Passphrase generator](https://squishkit.site/en/passphrase/): Random multi-word passphrases (diceware) that are strong and easy to type
- [Password generator](https://squishkit.site/en/password/): Strong random passwords with the characters you choose, and their strength in bits
- [Redact text](https://squishkit.site/en/text-redact/): Hide emails, phone numbers, card numbers, IDs and names in text

### Social

- [Caption formatter](https://squishkit.site/en/caption-format/): Tidy hashtags and line breaks, and check each platform’s length limit

### Business

- [Loan, EMI & mortgage calculator](https://squishkit.site/en/loan/): Monthly payment, total interest and an amortization schedule
- [Margin & markup calculator](https://squishkit.site/en/margin/): Profit margin, markup and selling price from cost
- [VAT, GST & sales tax calculator](https://squishkit.site/en/vat/): Add tax to a price or take it out, at the rate you enter

348 more tools are planned; see [docs/tools.md](docs/tools.md). Ideas and help are
welcome; see [CONTRIBUTING.md](CONTRIBUTING.md).

## Languages

English (`en`), हिन्दी (`hi`), Español (`es`), العربية (`ar`), 简体中文 (`zh`). English is the source; the
other languages are machine-translated until a native speaker reviews them, and every such
page links to the file to improve.

## Development

Requirements: Node 24 and pnpm (the version is pinned in `package.json`; `corepack enable`
picks it up).

```sh
git clone https://github.com/adityapradhan10/squishkit.git
cd squishkit
pnpm install
pnpm dev            # local dev server
pnpm check          # typecheck
pnpm lint           # ESLint + CSS rules
pnpm test           # unit tests
pnpm crap           # unit tests with coverage, then the CRAP check
pnpm knip           # unused files, exports and dependencies
pnpm dupes          # duplicate code
pnpm build          # production build, share images, and privacy, bundle-size and license checks
pnpm e2e            # Playwright in Chromium, Firefox and WebKit (setup: CONTRIBUTING.md)
pnpm new-tool <id> <category> [file|text|generator|calculator]
```

How the project is built: [docs/architecture.md](docs/architecture.md). The checks and their
limits: [docs/guardrails.md](docs/guardrails.md). License rules and
browser limits: [docs/risks.md](docs/risks.md). Hosting: [docs/hosting.md](docs/hosting.md).

## Security

Please report vulnerabilities privately; see [SECURITY.md](SECURITY.md).

## License

MIT; see [LICENSE](LICENSE). Third-party code shipped to browsers is listed with its license in
`THIRD-PARTY.txt`, generated by every build; font and word-list licenses are in
`public/licenses/`.

<!-- Generated by scripts/readme.ts from src/config/site.ts and the tool registry. Edit those, then run `pnpm readme`. -->
