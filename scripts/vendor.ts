/**
 * Copies runtime data files that libraries fetch by URL into public/vendor/ (gitignored), so they
 * are served from our own origin. Runs as part of `pnpm gen`.
 *
 * pdf.js: CMaps (CJK text), standard fonts, ICC profile and WASM image decoders (OpenJPEG, JBIG2,
 * qcms). QuickJS (PDF scripting) is NOT copied: we never run scripts inside PDFs.
 */
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const root = new URL('../', import.meta.url).pathname;
const out = join(root, 'public/vendor');

const pdfjs = dirname(require.resolve('pdfjs-dist/package.json'));
const dest = join(out, 'pdfjs');
if (existsSync(dest)) rmSync(dest, { recursive: true });
mkdirSync(dest, { recursive: true });
for (const dir of ['cmaps', 'standard_fonts', 'iccs']) cpSync(join(pdfjs, dir), join(dest, dir), { recursive: true });
mkdirSync(join(dest, 'wasm'));
for (const f of readdirSync(join(pdfjs, 'wasm'))) {
  if (/quickjs/i.test(f)) continue;
  cpSync(join(pdfjs, 'wasm', f), join(dest, 'wasm', f));
}
console.log('vendor: pdf.js data copied to public/vendor/pdfjs');
