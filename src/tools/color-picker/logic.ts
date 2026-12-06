/** Color picker rows: every notation of one color, plus its closest CSS name and contrast. */
import { closestName, contrast, isDisplayable, notations, parseColor, type Color } from '../../lib/color';

export const rowKeys = ['hex', 'rgb', 'hsl', 'hwb', 'oklch', 'oklab', 'lab', 'lch', 'p3'] as const;

export interface Described {
  color: Color;
  values: ReturnType<typeof notations>;
  inSrgb: boolean;
  name: string;
  /** CIEDE2000 distance to that name; below 0.5 we call it exact. */
  nameDistance: number;
  onWhite: number;
  onBlack: number;
}

export function describe(input: string): Described | null {
  const color = parseColor(input);
  if (!color) return null;
  const { name, distance } = closestName(color);
  return {
    color,
    values: notations(color),
    inSrgb: isDisplayable(color),
    name,
    nameDistance: distance,
    onWhite: contrast(color, { mode: 'rgb', r: 1, g: 1, b: 1 }),
    onBlack: contrast(color, { mode: 'rgb', r: 0, g: 0, b: 0 }),
  };
}
