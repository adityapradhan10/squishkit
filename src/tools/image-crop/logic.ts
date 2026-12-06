import { formatExt, formatOf, type OutputFormat } from '../../lib/image/formats';
import type { FileKind } from '../../lib/tool';

/** A crop in image pixels (after EXIF orientation is applied, as the browser shows the image). */
export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}
export type Handle = 'move' | 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw';
export const aspects = ['free', 'original', '1:1', '4:5', '3:4', '2:3', '9:16', '4:3', '3:2', '16:9'] as const;
export type Aspect = (typeof aspects)[number];
export type Shape = 'rect' | 'rounded' | 'circle';
export type FormatChoice = 'same' | 'png' | 'jpeg' | 'webp';

export interface CropOptions {
  readonly aspect: Aspect;
  readonly shape: Shape;
  /** Corner radius for 'rounded', in percent of the shorter side (1–50). */
  readonly radius: number;
  readonly format: FormatChoice;
  readonly quality: number;
}
export const DEFAULTS: CropOptions = { aspect: 'free', shape: 'rect', radius: 12, format: 'same', quality: 90 };

/** Width / height, or null for a free crop. */
export function ratioOf(aspect: Aspect, imgW: number, imgH: number): number | null {
  if (aspect === 'free') return null;
  if (aspect === 'original') return imgW / imgH;
  const [a, b] = aspect.split(':').map(Number);
  return a! / b!;
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

/** Whole pixels, at least 1×1, inside the image. */
export function clampRect(r: Rect, W: number, H: number): Rect {
  const w = clamp(Math.round(r.w), 1, W);
  const h = clamp(Math.round(r.h), 1, H);
  return { x: clamp(Math.round(r.x), 0, W - w), y: clamp(Math.round(r.y), 0, H - h), w, h };
}

export const fullRect = (W: number, H: number): Rect => ({ x: 0, y: 0, w: W, h: H });

/** The largest rectangle of this ratio that fits in the image, centred. */
export function largest(ratio: number | null, W: number, H: number): Rect {
  if (!ratio) return fullRect(W, H);
  const w = Math.min(W, H * ratio);
  const h = w / ratio;
  return clampRect({ x: (W - w) / 2, y: (H - h) / 2, w, h }, W, H);
}

/**
 * Gives a crop a new ratio, keeping its centre and roughly its area, then fits it in the image.
 * Used when the aspect choice changes.
 */
export function reshape(r: Rect, ratio: number | null, W: number, H: number): Rect {
  if (!ratio) return r;
  const area = r.w * r.h;
  let w = Math.sqrt(area * ratio);
  let h = w / ratio;
  const s = Math.min(1, W / w, H / h);
  w *= s;
  h *= s;
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  return clampRect({ x: cx - w / 2, y: cy - h / 2, w, h }, W, H);
}

/** Where a drag of (dx, dy) image pixels on a handle takes the crop that was `start` when the drag began. */
export function drag(start: Rect, handle: Handle, dx: number, dy: number, ratio: number | null, W: number, H: number): Rect {
  if (handle === 'move')
    return clampRect({ ...start, x: clamp(start.x + dx, 0, W - start.w), y: clamp(start.y + dy, 0, H - start.h) }, W, H);
  const west = handle.includes('w');
  const east = handle.includes('e');
  const north = handle.includes('n');
  const south = handle.includes('s');
  let l = start.x;
  let t = start.y;
  let r = start.x + start.w;
  let b = start.y + start.h;
  if (west) l = clamp(l + dx, 0, r - 1);
  if (east) r = clamp(r + dx, l + 1, W);
  if (north) t = clamp(t + dy, 0, b - 1);
  if (south) b = clamp(b + dy, t + 1, H);
  if (!ratio) return clampRect({ x: l, y: t, w: r - l, h: b - t }, W, H);

  const horizontal = west || east;
  const vertical = north || south;
  if (horizontal && vertical) {
    // Corner: the opposite corner stays put; the larger of the two changes wins.
    const ax = west ? start.x + start.w : start.x;
    const ay = north ? start.y + start.h : start.y;
    let w = Math.max(r - l, (b - t) * ratio);
    let h = w / ratio;
    const maxW = west ? ax : W - ax;
    const maxH = north ? ay : H - ay;
    const s = Math.min(1, maxW / w, maxH / h);
    w *= s;
    h *= s;
    return clampRect({ x: west ? ax - w : ax, y: north ? ay - h : ay, w, h }, W, H);
  }
  if (horizontal) {
    // Side edge: the other side stays put, the height follows and stays centred.
    const ax = west ? start.x + start.w : start.x;
    const cy = start.y + start.h / 2;
    let w = r - l;
    let h = w / ratio;
    const maxH = 2 * Math.min(cy, H - cy);
    if (h > maxH) {
      h = maxH;
      w = h * ratio;
    }
    return clampRect({ x: west ? ax - w : ax, y: cy - h / 2, w, h }, W, H);
  }
  const ay = north ? start.y + start.h : start.y;
  const cx = start.x + start.w / 2;
  let h = b - t;
  let w = h * ratio;
  const maxW = 2 * Math.min(cx, W - cx);
  if (w > maxW) {
    w = maxW;
    h = w / ratio;
  }
  return clampRect({ x: cx - w / 2, y: north ? ay - h : ay, w, h }, W, H);
}

/** Arrow keys move the crop by about 1% of the image; with `resize` they grow or shrink it from the bottom-right corner. */
export function nudge(r: Rect, key: string, resize: boolean, ratio: number | null, W: number, H: number): Rect | null {
  const step = Math.max(1, Math.round(Math.max(W, H) / 100));
  const d: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
  const v = d[key];
  if (!v) return null;
  return drag(r, resize ? 'se' : 'move', v[0], v[1], ratio, W, H);
}

/** Sets one number of the crop from the X / Y / width / height fields. With a ratio, width and height follow each other. */
export function withField(r: Rect, field: keyof Rect, value: number, ratio: number | null, W: number, H: number): Rect {
  if (!Number.isFinite(value)) return r;
  if (field === 'x' || field === 'y') return clampRect({ ...r, [field]: value }, W, H);
  let w = field === 'w' ? clamp(value, 1, W) : r.w;
  let h = field === 'h' ? clamp(value, 1, H) : r.h;
  if (ratio) {
    if (field === 'w') h = w / ratio;
    else w = h * ratio;
    const s = Math.min(1, W / w, H / h);
    w *= s;
    h *= s;
  }
  // Grow from the top-left corner; if that runs off the image, slide back in.
  return clampRect({ x: Math.min(r.x, W - w), y: Math.min(r.y, H - h), w, h }, W, H);
}

/** Shapes other than rectangles need transparency, which JPEG can't store, so they become PNG. */
export function targetFormat(kind: FileKind, choice: FormatChoice, shape: Shape): OutputFormat {
  const f = choice === 'same' ? (formatOf(kind) ?? 'png') : choice;
  return shape !== 'rect' && f === 'jpeg' ? 'png' : f;
}

export function outputName(name: string, format: OutputFormat): string {
  const dot = name.lastIndexOf('.');
  const base = dot > 0 ? name.slice(0, dot) : name || 'image';
  return `${base}-cropped.${formatExt[format]}`;
}

/** Scales a crop chosen on a W×H view to the decoded image (they only differ if a fallback decoder ignored EXIF orientation). */
export function scaleRect(r: Rect, fromW: number, fromH: number, toW: number, toH: number): Rect {
  if (fromW === toW && fromH === toH) return r;
  return clampRect({ x: (r.x * toW) / fromW, y: (r.y * toH) / fromH, w: (r.w * toW) / fromW, h: (r.h * toH) / fromH }, toW, toH);
}
