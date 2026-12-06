import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Color picker & converter',
  short: 'Convert a color between HEX, RGB, HSL, HWB, OKLCH, LAB and more; pick from screen',
  description: 'Type or pick a color and get it in HEX, RGB, HSL, HWB, OKLCH, OKLab, LAB, LCH and Display P3, with its closest CSS name and contrast on white and black.',
  keywords: 'color picker color converter hex to rgb rgb to hex hsl oklch lab lch display p3 css color eyedropper color code',
  underTheHood: 'Conversions use culori (MIT). Colors outside the sRGB range (from OKLCH or Display P3) are brought into range for HEX, RGB, HSL and HWB by lowering chroma, which keeps hue and lightness. The eyedropper uses your browser’s EyeDropper feature (Chrome and Edge on desktop); nothing about the screen is captured or sent.',
  color: 'Color',
  colorHint: 'Any CSS color: #1e90ff, rgb(30 144 255), hsl(…), oklch(…), or a name like tomato.',
  pick: 'Pick a color from the screen',
  invalid: 'That isn’t a color CSS understands.',
  values: 'Values',
  swatch: 'Swatch of {color}',
  nameExact: 'CSS name: {name}',
  nameClose: 'Closest CSS name: {name}',
  contrast: 'Contrast {white} on white, {black} on black',
  outOfGamut: 'This color is outside sRGB, so HEX, RGB, HSL and HWB show the nearest color screens without wide gamut can show.',
  rows: { hex: 'HEX', rgb: 'RGB', hsl: 'HSL', hwb: 'HWB', oklch: 'OKLCH', oklab: 'OKLab', lab: 'LAB', lch: 'LCH', p3: 'Display P3' },
  empty: 'Type a color to convert it.',
} as const;

export type Messages = Widen<typeof en>;
export default en;
