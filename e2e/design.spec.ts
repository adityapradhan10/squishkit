import { readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

/**
 * Design sanity: geometry rules every page must keep, measured in the real browser so a CSS
 * change that knocks a mark out of its box or a control out of line fails here, not in review.
 * Runs over every English and Arabic page (left-to-right and right-to-left) at desktop and phone width.
 */
const dist = new URL('../dist/', import.meta.url).pathname;
function* pages(dir: string): Generator<string> {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (!['_astro', 'vendor', 'fonts', 'licenses', 'search'].includes(name)) yield* pages(p);
    } else if (name === 'index.html') yield `/${relative(dist, p).replace(/index\.html$/, '')}`;
  }
}
const all = [...pages(dist)].sort();

/** Returns every broken rule on the page, as readable lines. */
function problems(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [];
    const box = (e: Element) => e.getBoundingClientRect();
    const shown = (e: Element) => {
      const b = box(e);
      // react-aria's visually hidden inputs are clipped to 1px; they are not what people see.
      return b.width > 0 && b.height > 0 && !e.closest('[style*="clip"]') && getComputedStyle(e).visibility !== 'hidden';
    };
    const name = (e: Element) => `${e.tagName.toLowerCase()}.${[...e.classList].join('.')} "${(e.textContent ?? '').trim().slice(0, 30)}"`;
    const mid = (b: DOMRect) => ({ x: b.left + b.width / 2, y: b.top + b.height / 2 });
    /** The y of an element's first text baseline: a zero-size inline-block sits on it. */
    const baseline = (e: Element) => {
      const probe = document.createElement('span');
      probe.style.cssText = 'display:inline-block;inline-size:0;block-size:0;vertical-align:baseline';
      const walker = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
      let t: Node | null;
      while ((t = walker.nextNode())) if (t.textContent?.trim() && !t.parentElement?.closest('[style*="clip"]')) break;
      if (!t) return null;
      // Wrap the text with the probe, so a text node that is a direct flex child stays one item.
      const wrap = document.createElement('span');
      t.parentNode!.insertBefore(wrap, t);
      wrap.append(probe, t);
      const y = box(probe).top;
      wrap.replaceWith(t);
      return y;
    };

    // 1. Glyphs sit in the middle of their box and fit inside it.
    for (const g of document.querySelectorAll('.check .box > svg, .btn > svg:only-child, .palette-ico > svg')) {
      if (!shown(g)) continue;
      const a = box(g);
      const c = box(g.parentElement!);
      const d = { x: mid(a).x - mid(c).x, y: mid(a).y - mid(c).y };
      if (Math.abs(d.x) > 0.6 || Math.abs(d.y) > 0.6) out.push(`glyph off centre by ${d.x.toFixed(1)},${d.y.toFixed(1)}: ${name(g.parentElement!)}`);
      if (a.width > c.width + 0.5 || a.height > c.height + 0.5) out.push(`glyph bigger than its box: ${name(g.parentElement!)}`);
    }
    // 2. Checkbox and radio marks line up with the first line of their label.
    for (const e of document.querySelectorAll('.check, .choice')) {
      const m = e.querySelector('.box, .radio');
      if (!m || !shown(e)) continue;
      const walker = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
      let t: Node | null;
      while ((t = walker.nextNode())) if (t.textContent?.trim() && !t.parentElement?.closest('[style*="clip"]')) break;
      if (!t) continue;
      const r = document.createRange();
      r.selectNodeContents(t);
      // Skip empty boxes: Firefox gives the invisible direction marks around a Latin label one.
      const line = [...r.getClientRects()].find((x) => x.width > 0 && x.height > 0);
      if (!line) continue;
      const d = mid(box(m)).y - mid(line).y;
      if (Math.abs(d) > 1.5) out.push(`mark ${d.toFixed(1)}px off its label line: ${name(e)}`);
    }
    // 3. Choice labels never run out of their box.
    for (const e of document.querySelectorAll('.choice, .btn, .field-label')) {
      if (shown(e) && e.scrollWidth > e.clientWidth + 1) out.push(`text overflows: ${name(e)}`);
    }
    // 4. A select's chevron is as far from the end edge as its text is from the start edge.
    for (const s of document.querySelectorAll('.select')) {
      const sel = s.querySelector('select');
      const icon = s.querySelector('svg');
      if (!sel || !icon || !shown(sel)) continue;
      const b = box(sel);
      const i = box(icon);
      const rtl = getComputedStyle(sel).direction === 'rtl';
      // The chevron is drawn from 6.5 to 17.5 of a 24-unit box.
      const glyphGap = rtl ? i.left + (i.width * 6.5) / 24 - b.left : b.right - (i.right - (i.width * 6.5) / 24);
      const pad = parseFloat(getComputedStyle(sel).paddingInlineStart) + parseFloat(getComputedStyle(sel).borderInlineStartWidth);
      if (Math.abs(glyphGap - pad) > 2) out.push(`chevron ${glyphGap.toFixed(1)}px from the edge, text ${pad.toFixed(1)}px: ${name(sel)}`);
      if (Math.abs(mid(i).y - mid(b).y) > 0.6) out.push(`chevron not vertically centred: ${name(sel)}`);
    }
    // 5. A field label and the buttons beside it share a baseline.
    for (const l of document.querySelectorAll('.field-label')) {
      const label = l.firstElementChild;
      const btn = l.querySelector('.actions .btn');
      if (!label || !btn || !shown(btn) || label === btn.closest('.actions')) continue;
      if (box(btn).top >= box(label).bottom - 2) continue; // wrapped onto its own line
      const a = baseline(label);
      const b = baseline(btn);
      if (a !== null && b !== null && Math.abs(a - b) > 1) out.push(`label and its buttons ${(a - b).toFixed(1)}px off baseline: ${name(l)}`);
    }
    // 6. Icon-only buttons are square.
    for (const b of document.querySelectorAll('.btn-icon')) {
      const r = box(b);
      if (shown(b) && Math.abs(r.width - r.height) > 0.5) out.push(`icon button ${r.width.toFixed(1)}×${r.height.toFixed(1)}: ${name(b)}`);
    }
    // 7. Controls side by side on one line are the same height.
    for (const row of document.querySelectorAll('.field-row, .convert-row, .qp, .color-field, .num')) {
      const items = [...row.querySelectorAll(':scope > .btn, :scope > .input, :scope > .select, :scope > .field .input')].filter(shown);
      for (let i = 1; i < items.length; i++) {
        const a = box(items[i - 1]!);
        const b = box(items[i]!);
        if (Math.abs(a.bottom - b.bottom) < 3 && Math.abs(a.height - b.height) > 1) out.push(`row of ${a.height}px and ${b.height}px controls: ${name(row)}`);
      }
    }
    // 8. Targets are at least 24px (WCAG 2.2 AA), except inline links in text.
    for (const e of document.querySelectorAll('button, select, input:not([type=hidden]):not([type=range]), summary, .btn')) {
      if (!shown(e) || e.matches('.crop-h, .linkish-btn, .sr-only')) continue;
      const r = box(e);
      if (r.width < 24 || r.height < 24) out.push(`target ${r.width.toFixed(0)}×${r.height.toFixed(0)}: ${name(e)}`);
    }
    // 9. Shortcuts read left to right in every language.
    for (const k of document.querySelectorAll('kbd')) if (getComputedStyle(k).direction !== 'ltr') out.push(`shortcut not left-to-right: ${name(k)}`);
    return out;
  });
}

for (const lang of ['en', 'ar']) {
  const paths = all.filter((p) => p.startsWith(`/${lang}/`));
  for (const width of [1280, 360]) {
    test(`design rules hold on ${paths.length} ${lang} pages at ${width}px`, async ({ page }) => {
      test.setTimeout(30_000 + paths.length * 1_500);
      await page.setViewportSize({ width, height: 900 });
      const found: string[] = [];
      for (const path of paths) {
        await page.goto(path);
        // Tick a few boxes so their marks are drawn and measured.
        const boxes = await page.locator('.check:not([data-selected])').elementHandles();
        for (const c of boxes.slice(0, 3)) if (await c.isVisible()) await c.click();
        for (const p of await problems(page)) found.push(`${path}: ${p}`);
      }
      expect(found).toEqual([]);
    });
  }
}
