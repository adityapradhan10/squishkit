/**
 * Translation checks beyond what TypeScript already enforces (same keys in every locale):
 * - placeholders: every locale uses the same {variables} as English for each message;
 * - ICU plurals: braces balance and every plural has an `other` branch;
 * - no empty translations where English has text (except EMPTY_OK);
 * - tool messages: every top-level key is used by the tool's code;
 * - review-status.json lists only files that exist.
 * Warnings (not failures): strings identical to English, core keys that look unused.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { locales } from '../src/i18n/locales';

const root = new URL('../', import.meta.url).pathname;
const META = new Set(['title', 'short', 'description', 'keywords', 'underTheHood']);
/** Keys that are intentionally empty in some locales (word order puts the text elsewhere). */
const EMPTY_OK = new Set(['zh:home.titleA', 'hi:home.titleA', 'ar:home.titleA', 'es:home.titleA', 'zh:home.titleB', 'hi:home.titleB', 'ar:home.titleB', 'es:home.titleB']);
const errors: string[] = [];
const warnings: string[] = [];

type Tree = { [k: string]: string | Tree };
function flatten(t: Tree, prefix = '', out = new Map<string, string>()) {
  for (const [k, v] of Object.entries(t)) {
    if (typeof v === 'string') out.set(prefix + k, v);
    else flatten(v, `${prefix}${k}.`, out);
  }
  return out;
}

/** Top-level argument names and structural problems of an ICU-lite message. */
function analyse(msg: string): { vars: Set<string>; problem: string | null } {
  const vars = new Set<string>();
  let depth = 0;
  for (let i = 0; i < msg.length; i++) {
    const c = msg[i];
    if (c === '{') {
      if (depth === 0) {
        const m = /^\{\s*([A-Za-z_][\w]*)\s*(,\s*(plural|select)\s*,)?/.exec(msg.slice(i));
        if (!m) return { vars, problem: 'malformed argument' };
        vars.add(m[1]!);
        if (m[3] === 'plural' || m[3] === 'select') {
          const end = matching(msg, i);
          if (end < 0) return { vars, problem: 'unbalanced braces' };
          if (!/\bother\s*\{/.test(msg.slice(i, end))) return { vars, problem: `${m[3]} without "other"` };
        }
      }
      depth++;
    } else if (c === '}') {
      // A lone "}" outside any argument is printed as is.
      if (depth > 0) depth--;
    }
  }
  return { vars, problem: depth ? 'unbalanced braces' : null };
}
function matching(s: string, open: number) {
  let d = 0;
  for (let i = open; i < s.length; i++) {
    if (s[i] === '{') d++;
    else if (s[i] === '}' && --d === 0) return i;
  }
  return -1;
}

function compare(label: string, byLocale: Map<string, Tree>) {
  const en = flatten(byLocale.get('en')!);
  for (const [key, text] of en) {
    const a = analyse(text);
    if (a.problem) errors.push(`${label} en:${key}: ${a.problem}`);
  }
  for (const lang of locales) {
    if (lang === 'en') continue;
    const tree = byLocale.get(lang);
    if (!tree) {
      errors.push(`${label}: missing locale ${lang}`);
      continue;
    }
    const other = flatten(tree);
    for (const [key, enText] of en) {
      const text = other.get(key);
      if (text === undefined) {
        errors.push(`${label} ${lang}:${key}: missing`);
        continue;
      }
      if (!text.trim() && enText.trim() && !EMPTY_OK.has(`${lang}:${key}`)) errors.push(`${label} ${lang}:${key}: empty`);
      const a = analyse(text);
      if (a.problem) errors.push(`${label} ${lang}:${key}: ${a.problem}`);
      const ev = [...analyse(enText).vars].sort().join(',');
      const lv = [...a.vars].sort().join(',');
      if (ev !== lv) errors.push(`${label} ${lang}:${key}: placeholders {${lv}} differ from English {${ev}}`);
      if (text === enText && /\p{L}{4,}/u.test(text) && !/^[\p{Lu}\d\s,./+-]+$/u.test(text)) warnings.push(`${label} ${lang}:${key}: same as English`);
    }
    for (const key of other.keys()) if (!en.has(key)) errors.push(`${label} ${lang}:${key}: not in English`);
  }
}

// Core messages
const core = new Map<string, Tree>();
for (const lang of locales) {
  const mod = (await import(pathToFileURL(join(root, `src/i18n/messages/${lang}.ts`)).href)) as Record<string, Tree>;
  core.set(lang, mod[lang]!);
}
compare('core', core);

// Core keys that look unused (warning): the leaf name never appears as `.leaf` outside messages.
const srcFiles: string[] = [];
const walk = (dir: string) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (!['messages', 'generated'].includes(e.name)) walk(p);
    } else if (/\.(ts|tsx|astro)$/.test(e.name)) srcFiles.push(p);
  }
};
walk(join(root, 'src'));
const allSrc = srcFiles.map((f) => readFileSync(f, 'utf8')).join('\n');
for (const key of flatten(core.get('en')!).keys()) {
  const [section, leaf] = [key.split('.').slice(0, -1).join('.'), key.split('.').at(-1)!];
  if (!new RegExp(`\\.${leaf}\\b|['"\`]${leaf}['"\`]`).test(allSrc) && section !== 'categories') warnings.push(`core en:${key}: looks unused`);
}

// Tools
const toolsDir = join(root, 'src/tools');
for (const id of readdirSync(toolsDir)) {
  const dir = join(toolsDir, id);
  const msgs = new Map<string, Tree>();
  for (const lang of locales) {
    const file = join(dir, 'i18n', `${lang}.ts`);
    if (existsSync(file)) msgs.set(lang, (await import(pathToFileURL(file).href)).default as Tree);
  }
  if (!msgs.has('en')) {
    errors.push(`${id}: no i18n/en.ts`);
    continue;
  }
  compare(id, msgs);
  const code = readdirSync(dir)
    .filter((f) => /\.(ts|tsx)$/.test(f) && !/\.(test|spec)\.ts$/.test(f))
    .map((f) => readFileSync(join(dir, f), 'utf8'))
    .join('\n');
  // Dynamic access like t[`${kind}Hint`] counts for every key it can produce.
  const dynamic = [...code.matchAll(/\bt\[`([^`]*)`\]/g)].map((m) => new RegExp(`^${m[1]!.replace(/\$\{[^}]+\}/g, '\\w+')}$`));
  for (const key of Object.keys(msgs.get('en')!)) {
    if (META.has(key)) continue;
    if (!new RegExp(`\\bt\\.${key}\\b`).test(code) && !dynamic.some((re) => re.test(key))) errors.push(`${id}: message "${key}" is never used (t.${key})`);
  }
}

// review-status.json
const review = JSON.parse(readFileSync(join(root, 'src/i18n/review-status.json'), 'utf8')) as { reviewed: Record<string, string[]> };
for (const [lang, files] of Object.entries(review.reviewed)) {
  if (!(locales as readonly string[]).includes(lang)) errors.push(`review-status.json: unknown locale ${lang}`);
  for (const f of files) if (!existsSync(join(root, f))) errors.push(`review-status.json: ${f} does not exist`);
}

if (warnings.length) console.warn(`i18n-check: ${warnings.length} warning(s)\n  ${warnings.slice(0, 40).join('\n  ')}${warnings.length > 40 ? '\n  …' : ''}`);
if (errors.length) {
  console.error(`i18n-check: ${errors.length} error(s)\n  ${errors.join('\n  ')}`);
  process.exit(1);
}
console.log('i18n-check: OK');
