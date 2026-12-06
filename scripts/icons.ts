/**
 * Renders the app icons (PNG) from public/favicon.svg with Chromium. Re-run after changing the
 * favicon: `pnpm tsx scripts/icons.ts`. Output is committed (public/icons/).
 */
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const root = new URL('../', import.meta.url).pathname;
// Light variant only: strip the dark-mode block so the icon is the same everywhere.
const svg = readFileSync(`${root}public/favicon.svg`, 'utf8').replace(/@media[^{]*\{(?:[^{}]*\{[^}]*\})*[^{}]*\}/, '');
const url = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

const browser = await chromium.launch();
const page = await browser.newPage();
for (const { name, size, pad, bg } of [
  { name: 'icon-192.png', size: 192, pad: 0.14, bg: '#ffffff' },
  { name: 'icon-512.png', size: 512, pad: 0.14, bg: '#ffffff' },
  { name: 'maskable-512.png', size: 512, pad: 0.24, bg: '#ffe26b' },
  { name: 'apple-touch-icon.png', size: 180, pad: 0.16, bg: '#ffffff' },
]) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<body style="margin:0;display:grid;place-items:center;width:${size}px;height:${size}px;background:${bg}"><img src="${url}" style="width:${Math.round(size * (1 - 2 * pad))}px"></body>`,
  );
  await page.waitForLoadState('load');
  await page.screenshot({ path: `${root}public/icons/${name}`, omitBackground: false });
}
await browser.close();
console.log('icons written to public/icons/');
