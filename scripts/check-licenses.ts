/**
 * License gate (CLAUDE.md rule 4).
 *
 * 1. Shipped code: every npm package whose modules end up in a browser bundle (recorded by the
 *    `shippedModules` plugin in astro.config.ts during `astro build`) must use an allowed
 *    permissive license. MPL-2.0 is allowed only for packages named in MPL_OK (unmodified).
 * 2. Everything else (build and test tooling): GPL/AGPL/LGPL fail unless listed in TOOLING_OK
 *    with the reason. They never reach users, but we still want to know.
 * 3. Writes public/licenses/THIRD-PARTY.txt (served at /licenses/THIRD-PARTY.txt) with the full
 *    license text of every shipped package and of the self-hosted pdf.js data files.
 *
 * Run after a build: `pnpm build` does it; `pnpm check:licenses` alone needs a previous build.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ALLOWED = new Set(['MIT', 'ISC', 'BSD-2-Clause', 'BSD-3-Clause', 'Apache-2.0', '0BSD', 'BlueOak-1.0.0', 'CC0-1.0', 'Zlib', 'Unlicense', 'Python-2.0']);
/** MPL-2.0 packages shipped unmodified (file-level copyleft; docs/risks.md §1). */
const MPL_OK = new Set<string>(['mediabunny', '@mediabunny/mp3-encoder', '@mediabunny/flac-encoder']);
/** Copyleft packages that are build/test tooling only (never shipped), with the reason. */
const TOOLING_OK: Record<string, string> = {
  '@img/sharp-libvips-linux-x64': 'Native image library used by Astro’s build-time image service; never shipped.',
  '@img/sharp-libvips-linuxmusl-x64': 'Same as above (musl build).',
  '@img/sharp-libvips-darwin-arm64': 'Same as above (macOS build).',
  '@img/sharp-libvips-darwin-x64': 'Same as above (macOS build).',
  '@img/sharp-libvips-linux-arm64': 'Same as above (ARM build).',
};
const COPYLEFT = /\b(A?GPL|LGPL)/i;

const root = new URL('../', import.meta.url).pathname;
type Pkg = { name: string; versions: string[]; paths: string[]; license: string };

function list(prod: boolean): Pkg[] {
  const out = execFileSync('pnpm', ['licenses', 'list', '--json', ...(prod ? ['--prod'] : [])], { cwd: root, encoding: 'utf8', maxBuffer: 64e6 });
  const byLicense = JSON.parse(out) as Record<string, { name: string; versions: string[]; paths: string[] }[]>;
  return Object.entries(byLicense).flatMap(([license, pkgs]) => pkgs.map((p) => ({ ...p, license })));
}

const shippedFile = join(root, 'node_modules/.cache/squishkit/shipped.json');
if (!existsSync(shippedFile)) {
  console.error('check-licenses: no build record found. Run `pnpm build` first.');
  process.exit(1);
}
const shippedIds = (JSON.parse(readFileSync(shippedFile, 'utf8')) as Record<string, string[]>)['client'] ?? [];
const shippedNames = new Set<string>();
for (const id of shippedIds) {
  const m = /node_modules\/((?:@[^/]+\/)?[^/]+)\/(?!.*node_modules\/)/.exec(id.replace(/\\/g, '/'));
  if (m) shippedNames.add(m[1]!);
}

// The service worker (dist/sw.js + dist/workbox-*.js) is generated outside Vite's environments,
// so its runtime is added by name.
if (existsSync(join(root, 'dist/sw.js'))) shippedNames.add('@vite-pwa/workbox-swkit');

const all = list(false);
const errors: string[] = [];
const shipped: Pkg[] = [];

for (const name of shippedNames) {
  const pkg = all.find((p) => p.name === name);
  if (!pkg) {
    errors.push(`${name}: shipped but not found in pnpm licenses output`);
    continue;
  }
  shipped.push(pkg);
  const ok = pkg.license.split(/\s+OR\s+|[()]/).some((l) => ALLOWED.has(l.trim()) || (l.trim() === 'MPL-2.0' && MPL_OK.has(name)));
  if (!ok) errors.push(`${name}: ${pkg.license} is not allowed in shipped code`);
}
for (const pkg of all) {
  if (shippedNames.has(pkg.name) || !COPYLEFT.test(pkg.license) || TOOLING_OK[pkg.name]) continue;
  errors.push(`${pkg.name}: ${pkg.license} (tooling) needs a reviewed entry in TOOLING_OK`);
}

if (errors.length) {
  console.error(`check-licenses: ${errors.length} problem(s)\n  ${errors.join('\n  ')}`);
  process.exit(1);
}

// THIRD-PARTY.txt
const licenseText = (dir: string) => {
  const file = readdirSync(dir).find((f) => /^(licen[cs]e|copying)(\.(md|txt))?$/i.test(f));
  return file ? readFileSync(join(dir, file), 'utf8').trim() : null;
};
function nestedLicenses(dir: string, depth = 0, rel = ''): { rel: string; text: string }[] {
  if (depth > 3) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.isDirectory()) return e.name === 'node_modules' ? [] : nestedLicenses(join(dir, e.name), depth + 1, `${rel}${e.name}/`);
    return depth > 0 && /^(licen[cs]e|copying)/i.test(e.name) && !/quickjs/i.test(e.name) ? [{ rel: `${rel}${e.name}`, text: readFileSync(join(dir, e.name), 'utf8').trim() }] : [];
  });
}

shipped.sort((a, b) => a.name.localeCompare(b.name));
const parts = [
  'Third-party software shipped with this site',
  '='.repeat(44),
  '',
  'Our own code is MIT-licensed (see LICENSE in the repository). The packages below run in your',
  'browser as part of this site; each keeps its own license, reproduced in full.',
  'Fonts are listed separately in /licenses/ (SIL Open Font License files). pdf.js data files',
  'served from /vendor/pdfjs/ are covered by the pdfjs-dist entries below. The passphrase generator',
  'uses the EFF Large Wordlist (CC BY 3.0 US, see /licenses/CC-BY-3.0-eff-wordlist.txt). The PDF',
  'text tools use data derived from the Unicode Character Database (see /licenses/Unicode-3.0.txt).',
  'The .gitignore generator bundles templates from https://github.com/github/gitignore (CC0-1.0).',
  '',
];
for (const p of shipped) {
  const text = licenseText(p.paths[0]!);
  parts.push('-'.repeat(78), `${p.name} ${p.versions.join(', ')} — ${p.license}`, '', text ?? `(No license file in the package; declared license: ${p.license}.)`, '');
  // Bundled native code (e.g. jSquash's compiled codecs) carries its own license files.
  for (const extra of nestedLicenses(p.paths[0]!)) parts.push(`[${p.name}/${extra.rel}]`, extra.text, '');
}
// Packages whose compiled native code ships without its upstream license file.
const UPSTREAM: Record<string, string> = {
  '@mediabunny/flac-encoder':
    'Contains libFLAC 1.5.0-27-g3f1ecff8 (BSD-3-Clause; full text above), unmodified, compiled to WebAssembly with Emscripten 4.0.21. Source: https://github.com/xiph/flac/commit/3f1ecff843dd1b8c07fbb5f59425a4ec71fe4f6c',
  '@mediabunny/mp3-encoder':
    'Contains LAME 3.100 (LGPL-2.0-or-later; full text above), unmodified, compiled to WebAssembly with Emscripten 4.0.21 and inlined in the encoder’s JavaScript file, which this site serves as a file of its own and loads only when MP3 output is chosen. Source: https://sourceforge.net/projects/lame/files/lame/3.100/ (lame-3.100.tar.gz, SHA-256 ddfe36cab873794038ae2c1210557ad34857a4b6bdc515785d1da9e175b1da1e). The WebAssembly binary has SHA-256 8cdb32adfc0fbf02bf530e1510c26d8f461d00ab763b76aa04e9df8db8563f6f; the commands that build it are in the package README (https://github.com/Vanilagy/mediabunny/tree/main/packages/mp3-encoder). To use a modified LAME, rebuild it that way and replace the file. LAME asks to be acknowledged: https://lame.sourceforge.io/',
  '@jsquash/avif': 'Contains libavif (BSD-2-Clause, https://github.com/AOMediaCodec/libavif/blob/main/LICENSE) and libaom (BSD-2-Clause with the AOMedia Patent License 1.0, https://aomedia.org/license/).',
};
for (const [name, note] of Object.entries(UPSTREAM)) if (shippedNames.has(name)) parts.push(`[${name}: upstream code]`, note, '');
writeFileSync(join(root, 'public/licenses/THIRD-PARTY.txt'), `${parts.join('\n')}\n`);
const distDir = join(root, 'dist/licenses');
if (existsSync(distDir)) writeFileSync(join(distDir, 'THIRD-PARTY.txt'), `${parts.join('\n')}\n`);
console.log(`check-licenses: ${shipped.length} shipped packages OK; ${all.length} total checked. THIRD-PARTY.txt written.`);
