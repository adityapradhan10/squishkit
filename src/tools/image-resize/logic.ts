import { formatExt, formatOf, type OutputFormat } from '../../lib/image/formats';
import type { FileKind } from '../../lib/tool';

export type SizeMode = 'percent' | 'fit' | 'exact';
export type FormatChoice = 'same' | OutputFormat;

export interface ResizeOptions {
  mode: SizeMode;
  percent: number;
  width: number;
  height: number;
  /** 'exact' only: keep proportions by deriving height from width. */
  keepRatio: boolean;
  format: FormatChoice;
  quality: number;
}

export const DEFAULTS: ResizeOptions = { mode: 'fit', percent: 50, width: 1920, height: 1920, keepRatio: true, format: 'same', quality: 82 };

const clampDim = (n: number) => Math.max(1, Math.min(30_000, Math.round(n)));

/** Output size for an image of w×h. `fit` never enlarges; the other modes do what they say. */
export function targetSize(w: number, h: number, o: ResizeOptions): { width: number; height: number } {
  if (o.mode === 'percent') return { width: clampDim((w * o.percent) / 100), height: clampDim((h * o.percent) / 100) };
  if (o.mode === 'fit') {
    const s = Math.min(1, o.width / w, o.height / h);
    return { width: clampDim(w * s), height: clampDim(h * s) };
  }
  if (o.keepRatio) return { width: clampDim(o.width), height: clampDim((o.width * h) / w) };
  return { width: clampDim(o.width), height: clampDim(o.height) };
}

/** GIF and BMP can't be written; they become PNG when "same" is chosen. */
export function targetFormat(kind: FileKind, choice: FormatChoice): OutputFormat {
  return choice === 'same' ? (formatOf(kind) ?? 'png') : choice;
}

export function outputName(name: string, format: OutputFormat, size: { width: number; height: number }) {
  const dot = name.lastIndexOf('.');
  const base = dot > 0 ? name.slice(0, dot) : name;
  return `${base}-${size.width}x${size.height}.${formatExt[format]}`;
}
