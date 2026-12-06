import { formatExt, formatOf, type OutputFormat } from '../../lib/image/formats';
import type { FileKind } from '../../lib/tool';

/**
 * Quarter turns and flips are the eight EXIF orientations (1–8). Each is the 2×2 matrix that takes
 * (x, y) (y pointing down) to (a·x + c·y, b·x + d·y), stored as [a, b, c, d] like canvas setTransform.
 */
export type Turn = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
type Mat = readonly [number, number, number, number];
const MATS: Record<Turn, Mat> = {
  1: [1, 0, 0, 1],
  2: [-1, 0, 0, 1], // mirror left–right
  3: [-1, 0, 0, -1], // 180°
  4: [1, 0, 0, -1], // mirror top–bottom
  5: [0, 1, 1, 0], // transpose
  6: [0, 1, -1, 0], // 90° clockwise
  7: [0, -1, -1, 0], // transverse
  8: [0, -1, 1, 0], // 90° counter-clockwise
};
const TURNS = [1, 2, 3, 4, 5, 6, 7, 8] as const;

export const matrixOf = (t: Turn): Mat => MATS[t];

/** `after` applied on top of `before`. */
export function compose(after: Turn, before: Turn): Turn {
  const [a, b, c, d] = MATS[after];
  const [e, f, g, h] = MATS[before];
  const m: Mat = [a * e + c * f, b * e + d * f, a * g + c * h, b * g + d * h];
  return TURNS.find((t) => MATS[t].every((v, i) => v === m[i]))!;
}
export const rotateRight = (t: Turn) => compose(6, t);
export const rotateLeft = (t: Turn) => compose(8, t);
export const flipH = (t: Turn) => compose(2, t);
export const flipV = (t: Turn) => compose(4, t);
export const swaps = (t: Turn) => t >= 5;

export type Corners = 'crop' | 'expand';
export type FormatChoice = 'same' | 'png' | 'jpeg' | 'webp';
export interface RotateOptions {
  readonly turn: Turn;
  /** Straighten, in degrees, clockwise positive (−45 to 45). */
  readonly angle: number;
  readonly corners: Corners;
  readonly lossless: boolean;
  readonly format: FormatChoice;
  readonly quality: number;
}
export const DEFAULTS: RotateOptions = { turn: 1, angle: 0, corners: 'crop', lossless: true, format: 'same', quality: 90 };

export const clampAngle = (deg: number) => (Number.isFinite(deg) ? Math.round(Math.min(45, Math.max(-45, deg)) * 10) / 10 : 0);

/**
 * The output size for an image w×h turned by `deg` (drawn at its own size, centred).
 * 'crop' keeps the original proportions and cuts the largest centred rectangle with no empty corners;
 * 'expand' grows the canvas so the whole image fits (corners transparent, or white in JPEG).
 */
export function straighten(w: number, h: number, deg: number, corners: Corners): { width: number; height: number } {
  const r = (Math.abs(deg) * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  if (!deg) return { width: w, height: h };
  if (corners === 'expand') return { width: Math.max(1, Math.round(w * c + h * s)), height: Math.max(1, Math.round(w * s + h * c)) };
  const k = Math.min(w / (w * c + h * s), h / (w * s + h * c));
  return { width: Math.max(1, Math.floor(w * k)), height: Math.max(1, Math.floor(h * k)) };
}

/** Size after quarter turns and flips. */
export const turnedSize = (w: number, h: number, t: Turn) => (swaps(t) ? { width: h, height: w } : { width: w, height: h });

/** Lossless means: a JPEG kept as JPEG, only turned or flipped, so just its orientation flag changes. */
export function canBeLossless(kind: FileKind, o: RotateOptions): boolean {
  return o.lossless && kind === 'image/jpeg' && o.angle === 0 && (o.format === 'same' || o.format === 'jpeg');
}

export function targetFormat(kind: FileKind, choice: FormatChoice): OutputFormat {
  return choice === 'same' ? (formatOf(kind) ?? 'png') : choice;
}

export function outputName(name: string, format: OutputFormat): string {
  const dot = name.lastIndexOf('.');
  const base = dot > 0 ? name.slice(0, dot) : name || 'image';
  return `${base}-rotated.${formatExt[format]}`;
}

/** CSS transform for the live preview: the image box is centred, then flipped/turned, then straightened. */
export function previewTransform(t: Turn, deg: number): string {
  const [a, b, c, d] = MATS[t];
  return `translate(-50%, -50%) rotate(${deg}deg) matrix(${a}, ${b}, ${c}, ${d}, 0, 0)`;
}
