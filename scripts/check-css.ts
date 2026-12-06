/**
 * Stylesheet rules, enforced on every .css and .astro file under src/:
 * 1. Logical properties only (no physical left/right).
 * 2. Type sizes, spacing and corner radii come from the tokens in src/styles/tokens.css: no raw
 *    rem/px/em numbers in font-size, gap, padding, margin or border-radius. Allowed: 0, 1px hairline
 *    gaps, percentages, and values that use the line height (lh), which tokens can't express.
 * 3. Colours come from tokens: no hex, rgb(), hsl() or oklch() literals outside tokens.css.
 * A custom property may hold a raw value (that is how a token or a local size gets its name).
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const PHYSICAL = /(^|[\s;{])(margin|padding|border)-(left|right)\b|(^|[\s;{])(left|right)\s*:|text-align:\s*(left|right)|float:\s*(left|right)/;
const SCALED = /^(font-size|(row-|column-)?gap|padding(-[a-z-]+)?|margin(-[a-z-]+)?|border(-[a-z]+)*-radius)$/;
const RAW_LENGTH = /(?<![\w-])-?\d*\.?\d+(rem|px|em)\b/;
const RAW_COLOUR = /#[0-9a-fA-F]{3,8}\b|\b(rgba?|hsla?|oklch|oklab|lab|lch)\(/;
const TOKENS = join('src', 'styles', 'tokens.css');

const bad: string[] = [];
function checkCss(p: string, css: string, startLine = 0) {
  // Comments can mention anything.
  const lines = css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' ')).split('\n');
  lines.forEach((line, i) => {
    const at = `${p}:${startLine + i + 1}`;
    if (PHYSICAL.test(line)) bad.push(`${at}: physical left/right (use logical properties): ${line.trim()}`);
    if (p === TOKENS) return;
    for (const m of line.matchAll(/(?:^|[;{]\s*)\s*((?:--)?[a-zA-Z][\w-]*)\s*:\s*([^;{}]+)/g)) {
      const [, prop, value] = m as unknown as [string, string, string];
      if (prop.startsWith('--')) continue;
      if (SCALED.test(prop) && RAW_LENGTH.test(value) && !/\blh\b/.test(value) && !/^\s*1px\s*$/.test(value))
        bad.push(`${at}: raw ${prop} "${value.trim()}" (use a token from tokens.css)`);
      if (RAW_COLOUR.test(value)) bad.push(`${at}: raw colour in ${prop} (use a --sk-* token): ${value.trim()}`);
    }
  });
}

function walk(dir: string) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith('.css')) checkCss(p, readFileSync(p, 'utf8'));
    else if (e.name.endsWith('.astro')) {
      // Only <style> blocks: inline SVG and markup are not CSS.
      const src = readFileSync(p, 'utf8');
      for (const m of src.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)) checkCss(p, m[1]!, src.slice(0, m.index).split('\n').length - 1);
      src.split('\n').forEach((line, i) => {
        if (/style=["'][^"']*/.test(line) && PHYSICAL.test(line)) bad.push(`${p}:${i + 1}: physical left/right in a style attribute`);
      });
    }
  }
}
walk('src');
if (bad.length) {
  console.error(`check-css found ${bad.length} problem(s):\n${bad.join('\n')}`);
  process.exit(1);
}
console.log('check-css: logical properties only, sizes and colours from tokens ✓');
