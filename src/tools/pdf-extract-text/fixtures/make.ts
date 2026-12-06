/**
 * Regenerates the fixtures: `pnpm tsx src/tools/pdf-extract-text/fixtures/make.ts`.
 * multilingual.pdf: 2 pages printed by Chromium with real fonts (English, Hindi, Arabic, Chinese).
 * scanned.pdf: one page holding only an image, like a scan with no text layer.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { PDFDocument } from '@cantoo/pdf-lib';
import { chromium } from '@playwright/test';

const dir = new URL('./', import.meta.url).pathname;

const html = `<!doctype html><meta charset="utf-8"><style>
body { font: 14px/1.4 sans-serif; margin: 40px; } p { margin: 0 0 18px; inline-size: 260px; } .page { break-after: page; }
</style>
<div class="page">
<h1>Quarterly report</h1>
<p>The committee reviewed the budget and approved the proposal for the new library building.</p>
<p>नमस्ते दुनिया, यह एक परीक्षण है।</p>
</div>
<div class="page">
<p dir="rtl">مرحبا بالعالم</p>
<p>你好，世界。这是第二页。</p>
</div>`;

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(html);
writeFileSync(`${dir}multilingual.pdf`, await page.pdf({ format: 'A5', printBackground: false }));
await browser.close();

const scan = await PDFDocument.create();
const png = await scan.embedPng(readFileSync(new URL('../../images-to-pdf/fixtures/alpha.png', import.meta.url)));
scan.addPage([200, 150]).drawImage(png, { x: 0, y: 0, width: 200, height: 150 });
writeFileSync(`${dir}scanned.pdf`, await scan.save());
console.log('fixtures written');
