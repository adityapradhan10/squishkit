/**
 * Color helpers shared by the design tools, on culori (MIT) in its tree-shakeable form: only the
 * color spaces registered here are bundled. CSS lab()/lch() are D50, as culori's lab/lch modes.
 */
import {
  clampChroma,
  colorsNamed,
  converter,
  differenceCiede2000,
  displayable,
  formatCss,
  formatHex,
  formatHex8,
  modeHsl,
  modeHwb,
  modeLab,
  modeLab65,
  modeLrgb,
  modeLch,
  modeOklab,
  modeOklch,
  modeP3,
  modeRgb,
  nearest,
  parse,
  useMode,
  wcagContrast,
  type Color,
  type Oklch,
  type Rgb,
} from 'culori/fn';

useMode(modeRgb);
useMode(modeHsl);
useMode(modeHwb);
useMode(modeLab);
// CIEDE2000 (closest names) works in D65 Lab.
useMode(modeLab65);
// WCAG luminance works in linear RGB.
useMode(modeLrgb);
useMode(modeLch);
useMode(modeOklab);
useMode(modeOklch);
useMode(modeP3);

export type { Color, Oklch, Rgb };
export const toRgb = converter('rgb');
export const toOklch = converter('oklch');
const toHsl = converter('hsl');
const toHwb = converter('hwb');
const toLab = converter('lab');
const toLch = converter('lch');
const toOklab = converter('oklab');
const toP3 = converter('p3');

/** Any CSS color string (hex with or without #, names, rgb(), hsl(), oklch()…), or null. */
export function parseColor(input: string): Color | null {
  const s = input.trim();
  if (!s) return null;
  const c = parse(s) ?? (/^[0-9a-f]{3,8}$/i.test(s) ? parse(`#${s}`) : undefined);
  return c ?? null;
}

/** The nearest sRGB color, keeping hue and lightness (chroma is reduced, not clipped). */
export const inGamut = (c: Color): Rgb => toRgb(displayable(c) ? c : clampChroma(c, 'oklch'));
export const isDisplayable = (c: Color) => displayable(c);
export const hex = (c: Color) => {
  const rgb = inGamut(c);
  return (rgb.alpha ?? 1) < 1 ? formatHex8(rgb) : formatHex(rgb);
};

const round = (n: number | undefined, digits: number) => {
  const v = Number((n ?? 0).toFixed(digits));
  return Object.is(v, -0) ? 0 : v;
};
const alphaPart = (a: number | undefined) => (a === undefined || a >= 1 ? '' : ` / ${round(a, 3)}`);
/** NaN hue (greys) prints as 0, which every browser accepts. */
const hue = (h: number | undefined) => round(Number.isNaN(h ?? NaN) ? 0 : h, 2);

/** Every common CSS notation for a color, in modern space-separated syntax. */
export function notations(c: Color): Record<'hex' | 'rgb' | 'hsl' | 'hwb' | 'oklch' | 'oklab' | 'lab' | 'lch' | 'p3', string> {
  const rgb = inGamut(c);
  const hsl = toHsl(rgb);
  const hwb = toHwb(rgb);
  const ok = toOklch(c);
  const okl = toOklab(c);
  const lab = toLab(c);
  const lch = toLch(c);
  const p3 = toP3(c);
  const a = alphaPart(c.alpha);
  return {
    hex: hex(c),
    rgb: `rgb(${Math.round(rgb.r * 255)} ${Math.round(rgb.g * 255)} ${Math.round(rgb.b * 255)}${a})`,
    hsl: `hsl(${hue(hsl.h)} ${round(hsl.s * 100, 1)}% ${round(hsl.l * 100, 1)}%${a})`,
    hwb: `hwb(${hue(hwb.h)} ${round(hwb.w * 100, 1)}% ${round(hwb.b * 100, 1)}%${a})`,
    oklch: `oklch(${round(ok.l * 100, 2)}% ${round(ok.c, 4)} ${hue(ok.h)}${a})`,
    oklab: `oklab(${round(okl.l * 100, 2)}% ${round(okl.a, 4)} ${round(okl.b, 4)}${a})`,
    lab: `lab(${round(lab.l, 2)}% ${round(lab.a, 2)} ${round(lab.b, 2)}${a})`,
    lch: `lch(${round(lch.l, 2)}% ${round(lch.c, 2)} ${hue(lch.h)}${a})`,
    p3: `color(display-p3 ${round(p3.r, 4)} ${round(p3.g, 4)} ${round(p3.b, 4)}${a})`,
  };
}

const named = Object.keys(colorsNamed);
const nearestNamed = nearest(named, differenceCiede2000());
/** The closest CSS named color and how far it is (CIEDE2000; under ~2 looks the same). */
export function closestName(c: Color): { name: string; distance: number } {
  const name = nearestNamed(inGamut(c), 1)[0] ?? 'black';
  return { name, distance: differenceCiede2000()(inGamut(c), parse(name)!) };
}

/** Foreground with alpha drawn over an opaque background. */
export function flatten(fg: Color, bg: Color): Rgb {
  const f = inGamut(fg);
  const b = inGamut({ ...bg, alpha: 1 });
  const a = f.alpha ?? 1;
  return { mode: 'rgb', r: f.r * a + b.r * (1 - a), g: f.g * a + b.g * (1 - a), b: f.b * a + b.b * (1 - a) };
}

/** WCAG 2.x contrast ratio (1–21) of text over a background (alpha is composited first). */
export const contrast = (fg: Color, bg: Color) => wcagContrast(flatten(fg, bg), inGamut({ ...bg, alpha: 1 }));

export const css = (c: Color) => formatCss(c);
