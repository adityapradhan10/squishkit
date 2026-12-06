/**
 * Share images: one 1200×630 PNG per page and language, written to dist/og/<lang>/<page>.png
 * after `astro build` (the layouts point og:image there, see src/lib/seo.ts).
 *
 * Cards are drawn by headless Chromium from an HTML template with the site's own fonts, so
 * Arabic, Devanagari and Chinese titles are shaped exactly as they are on the page. Needs
 * Chromium once: `pnpm exec playwright install chromium`.
 *
 *   tsx scripts/og.ts
 */
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Page } from '@playwright/test';
import { site } from '../src/config/site';
import { core, fmt } from '../src/i18n';
import { localeMeta, locales, type Locale } from '../src/i18n/locales';
import { icons } from '../src/lib/icons';
import { tools } from '../src/lib/registry';
import { OG_IMAGE, ogImagePath } from '../src/lib/seo';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');

interface Card {
  readonly out: string;
  readonly lang: Locale;
  readonly dir: 'ltr' | 'rtl';
  /** The title, with an optional highlighted middle part (the home page headline). */
  readonly title: readonly [string, string?, string?];
  readonly description: string;
  readonly icon?: string;
  readonly reassure: string;
  readonly note: string;
}

async function cards(): Promise<Card[]> {
  const out: Card[] = [];
  for (const lang of locales) {
    const m = core(lang);
    const say = fmt(lang);
    const base = { lang, dir: localeMeta[lang].dir, reassure: m.home.reassure, note: m.home.noteNothingSent };
    const card = (path: string, c: Pick<Card, 'title' | 'description' | 'icon'>) => out.push({ ...base, ...c, out: join(dist, ogImagePath(lang, path)) });

    card('/', { title: [m.home.titleA, m.home.titleMark, m.home.titleB], description: m.meta.description });
    card('/tools/', { title: [m.category.all], description: say(m.dashboard.lead, { count: tools.length }), icon: icons.search });
    card('/about/', { title: [m.about.title], description: say(m.about.lead, { name: site.name }), icon: icons.code });
    card('/privacy-policy/', { title: [m.privacyPage.title], description: m.privacyPage.lead, icon: icons.privacy });
    for (const t of tools) {
      const meta = ((await import(`../src/tools/${t.id}/i18n/${lang}.ts`)) as { default: { title: string; description: string } }).default;
      card(`/${t.id}/`, { title: [meta.title], description: meta.description, icon: icons[t.category] });
    }
  }
  return out;
}

const font = (file: string) => `url(data:font/woff2;base64,${readFileSync(join(root, 'public/fonts', file)).toString('base64')}) format("woff2")`;
const logo = readFileSync(join(root, 'public/favicon.svg'), 'utf8').replace(/<style>.*?<\/style>/, '');

// Colours and type follow src/styles/tokens.css (light theme): white paper, ink, blue pen, yellow highlighter.
const template = `<!doctype html>
<html><head><meta charset="utf-8"><script>/* tsx names inner functions with __name(); the page has no such helper. */ window.__name = (f) => f;</script><style>
@font-face { font-family: "Host Grotesk"; src: ${font('host-grotesk.woff2')}; font-weight: 300 800; unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215; }
@font-face { font-family: "Noto Sans Devanagari"; src: ${font('noto-sans-devanagari.woff2')}; font-weight: 100 900; unicode-range: U+0900-097F, U+1CD0-1CF9, U+200C-200D, U+20A8, U+20B9, U+25CC, U+A830-A839, U+A8E0-A8FF; }
@font-face { font-family: "Noto Sans Arabic"; src: ${font('noto-sans-arabic.woff2')}; font-weight: 100 900; unicode-range: U+0600-06FF, U+0750-077F, U+0870-088E, U+0890-0891, U+0897-08E1, U+08E3-08FF, U+200C-200E, U+2010-2011, U+204F, U+2E41, U+FB50-FDFF, U+FE70-FE74, U+FE76-FEFC; }
@font-face { font-family: "Kalam"; src: ${font('kalam.woff2')}; font-weight: 400; unicode-range: U+0000-00FF, U+2000-206F; }
@font-face { font-family: "Kalam"; src: ${font('kalam-devanagari.woff2')}; font-weight: 400; unicode-range: U+0900-097F, U+1CD0-1CF9, U+200C-200D, U+20B9, U+25CC, U+A830-A839, U+A8E0-A8FF; }
:root { --paper: #ffffff; --wash: #f6f6f4; --ink: #151513; --muted: #64635d; --edge: #dedcd7; --pen: #2f5bff; --hl: #ffe14d;
  --sans: "Host Grotesk", "Noto Sans Devanagari", "Noto Sans Arabic", "PingFang SC", "Noto Sans CJK SC", "WenQuanYi Zen Hei", sans-serif;
  --hand: "Kalam", "Noto Sans Arabic", "PingFang SC", "Noto Sans CJK SC", "WenQuanYi Zen Hei", cursive; }
* { box-sizing: border-box; margin: 0; }
html, body { inline-size: ${OG_IMAGE.width}px; block-size: ${OG_IMAGE.height}px; overflow: hidden; }
body { font-family: var(--sans); background: var(--paper); color: var(--ink); display: flex; flex-direction: column; -webkit-font-smoothing: antialiased; }
.top { display: flex; align-items: center; justify-content: space-between; padding: 56px 72px 0; }
.brand { display: flex; align-items: center; gap: 16px; font-size: 34px; font-weight: 700; letter-spacing: -0.01em; }
.brand svg { inline-size: 60px; block-size: 49px; }
.brand svg path, .brand svg circle { stroke: var(--ink); }
.note { font-family: var(--hand); font-size: 30px; color: var(--pen); transform: rotate(-3deg); white-space: nowrap; }
[dir="rtl"] .note { transform: rotate(3deg); }
.main { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 22px; padding: 0 72px; }
.icon { inline-size: 88px; block-size: 88px; border-radius: 22px; background: var(--wash); box-shadow: 0 0 0 1.5px var(--edge); display: grid; place-items: center; margin-block-end: 6px; }
.icon svg { inline-size: 54px; block-size: 54px; fill: none; stroke: var(--pen); stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round; }
h1 { font-size: var(--size, 80px); font-weight: 700; line-height: 1.08; letter-spacing: -0.025em; text-wrap: balance; }
[lang="hi"] h1, [lang="ar"] h1, [lang="zh"] h1 { letter-spacing: 0; line-height: 1.25; }
.hl { background: linear-gradient(transparent 56%, var(--hl) 56%, var(--hl) 90%, transparent 90%); padding-inline: 4px; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
p { font-size: var(--p-size, 31px); line-height: 1.38; color: var(--muted); max-inline-size: 1040px; }
p.clamp { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
.main { min-block-size: 0; overflow: hidden; }
.foot { display: flex; align-items: center; justify-content: space-between; gap: 32px; padding: 0 72px; block-size: 92px; background: var(--wash); border-block-start: 1.5px solid var(--edge); font-size: 26px; }
.domain { font-weight: 700; color: var(--ink); direction: ltr; }
.reassure { color: var(--muted); }
</style></head>
<body><div class="top"><div class="brand">${logo}<span>${site.name}</span></div><div class="note"></div></div>
<div class="main"><div class="icon"></div><h1></h1><p></p></div>
<div class="foot"><span class="domain">${site.domain}</span><span class="reassure"></span></div></body></html>`;

type Fit = 'full' | 'first sentence' | 'cut';

async function draw(page: Page, c: Card): Promise<Fit> {
  const fit = await page.evaluate((c): Fit => {
    const html = document.documentElement;
    html.lang = c.lang;
    html.dir = c.dir;
    document.querySelector('.note')!.textContent = c.note;
    document.querySelector('.reassure')!.textContent = c.reassure;
    const icon = document.querySelector<HTMLElement>('.icon')!;
    icon.hidden = !c.icon;
    icon.style.display = c.icon ? '' : 'none';
    icon.innerHTML = c.icon ? `<svg viewBox="0 0 24 24" aria-hidden="true">${c.icon}</svg>` : '';
    const h1 = document.querySelector('h1')!;
    const [a, mark, b] = c.title;
    h1.replaceChildren(a);
    if (mark) {
      const span = document.createElement('span');
      span.className = 'hl';
      span.textContent = mark;
      h1.append(span, b ?? '');
    }
    // Fit the content block between the header and the footer, with room to breathe: the title
    // on at most two lines, then the whole description in up to three lines, else its first
    // sentence. If neither fits, step the title down and try again; cut text only as a last resort.
    const p = document.querySelector('p')!;
    const main = document.querySelector<HTMLElement>('.main')!;
    const first = c.description.match(/^.+?[.!?।。！？؟](?=\s|$)/u)?.[0] ?? c.description;
    const lh = (el: Element) => parseFloat(getComputedStyle(el).lineHeight) / parseFloat(getComputedStyle(el).fontSize);
    const shown = [...main.children].filter((e) => (e as HTMLElement).style.display !== 'none');
    const contentHeight = () => shown.at(-1)!.getBoundingClientRect().bottom - shown[0]!.getBoundingClientRect().top;
    const room = main.clientHeight - 40;
    const fitTitle = (max: number) => {
      for (let size = max; size >= 44; size -= 4) {
        h1.style.setProperty('--size', `${size}px`);
        if (h1.getBoundingClientRect().height <= size * lh(h1) * 2 + 1) return;
      }
    };
    const fitDescription = (): Fit | null => {
      p.classList.remove('clamp');
      for (const text of [c.description, first]) {
        p.textContent = text;
        for (let size = 31; size >= 27; size -= 2) {
          p.style.setProperty('--p-size', `${size}px`);
          if (p.getBoundingClientRect().height <= size * lh(p) * 3 + 1 && contentHeight() <= room) return text === c.description ? 'full' : 'first sentence';
        }
      }
      return null;
    };
    for (let max = mark ? 88 : 80; max >= 52; max -= 8) {
      fitTitle(max);
      const fit = fitDescription();
      if (fit) return fit;
    }
    p.textContent = first;
    p.classList.add('clamp');
    return 'cut';
  }, c);
  await page.evaluate(() => document.fonts.ready);
  mkdirSync(dirname(c.out), { recursive: true });
  await page.screenshot({ path: c.out, type: 'png' });
  return fit;
}

const all = await cards();
const browser = await chromium.launch().catch((e: unknown) => {
  console.error(`og: Chromium is needed to draw share images. Install it once with: pnpm exec playwright install chromium\n${String(e)}`);
  process.exit(1);
});
const workers = 4;
const fits = new Map<string, Fit>();
await Promise.all(
  Array.from({ length: workers }, async (_, w) => {
    const page = await browser.newPage({ viewport: { width: OG_IMAGE.width, height: OG_IMAGE.height }, deviceScaleFactor: 1 });
    await page.setContent(template);
    await page.evaluate(() => document.fonts.ready);
    for (let i = w; i < all.length; i += workers) fits.set(all[i]!.out, await draw(page, all[i]!));
  }),
);
await browser.close();
const count = (f: Fit) => [...fits.values()].filter((v) => v === f).length;
console.log(`og: ${all.length} share images written to dist/og/ (${count('full')} with the full description, ${count('first sentence')} with its first sentence, ${count('cut')} cut).`);
for (const [out, f] of fits) if (f === 'cut') console.log(`  cut: ${out.slice(dist.length + 1)}`);
