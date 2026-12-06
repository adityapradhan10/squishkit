/**
 * Page layout for images → PDF. Pure: sizes are PDF points (1/72 inch).
 */

export const pageSizes = {
  a4: [595.28, 841.89],
  letter: [612, 792],
  legal: [612, 1008],
  a5: [419.53, 595.28],
  a3: [841.89, 1190.55],
} as const;
export type PageSize = keyof typeof pageSizes | 'image';
export const pageSizeIds: PageSize[] = ['a4', 'letter', 'image', 'legal', 'a5', 'a3'];

export type Orientation = 'auto' | 'portrait' | 'landscape';
export const margins = { none: 0, small: 18, large: 36 } as const;
export type Margin = keyof typeof margins;

export interface Options {
  readonly size: PageSize;
  readonly orientation: Orientation;
  readonly margin: Margin;
}

/** Image pixels become CSS pixels on an "image size" page: 96 per inch. */
export const PT_PER_PX = 72 / 96;

export interface Placement {
  readonly pageWidth: number;
  readonly pageHeight: number;
  /** Where the (upright) image goes, from the bottom-left corner, keeping its aspect ratio. */
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Lays one upright image (its displayed width and height in pixels) on a page. */
export function place(imgW: number, imgH: number, o: Options): Placement {
  const m = margins[o.margin];
  if (o.size === 'image') {
    const w = imgW * PT_PER_PX;
    const h = imgH * PT_PER_PX;
    return { pageWidth: w + 2 * m, pageHeight: h + 2 * m, x: m, y: m, width: w, height: h };
  }
  const [short, long] = pageSizes[o.size];
  const landscape = o.orientation === 'landscape' || (o.orientation === 'auto' && imgW > imgH);
  const pageWidth = landscape ? long : short;
  const pageHeight = landscape ? short : long;
  const boxW = pageWidth - 2 * m;
  const boxH = pageHeight - 2 * m;
  const scale = Math.min(boxW / imgW, boxH / imgH);
  const width = imgW * scale;
  const height = imgH * scale;
  return { pageWidth, pageHeight, x: (pageWidth - width) / 2, y: (pageHeight - height) / 2, width, height };
}

/**
 * The PDF transformation matrix [a b c d e f] that draws a stored image (the unit square, v = 1 at
 * its top row) into the box so it looks upright for an EXIF orientation 1–8. This lets JPEG bytes
 * go into the PDF untouched (no re-encoding) while phone photos still come out the right way up.
 */
export function orientationMatrix(orientation: number, box: { x: number; y: number; width: number; height: number }): [number, number, number, number, number, number] {
  // For each orientation: display s and t (0–1 across the box) as su·u + sv·v + s0 and tu·u + tv·v + t0.
  const table: Record<number, [number, number, number, number, number, number]> = {
    1: [1, 0, 0, 0, 1, 0],
    2: [-1, 0, 1, 0, 1, 0],
    3: [-1, 0, 1, 0, -1, 1],
    4: [1, 0, 0, 0, -1, 1],
    5: [0, -1, 1, -1, 0, 1],
    6: [0, 1, 0, -1, 0, 1],
    7: [0, 1, 0, 1, 0, 0],
    8: [0, -1, 1, 1, 0, 0],
  };
  const [su, sv, s0, tu, tv, t0] = table[orientation] ?? table[1]!;
  const { x, y, width: W, height: H } = box;
  return [W * su, H * tu, W * sv, H * tv, x + W * s0, y + H * t0];
}

/** "photo.jpg" → "photo.pdf"; several images → "images.pdf". */
export function outputName(names: readonly string[]): string {
  if (names.length !== 1) return 'images.pdf';
  const base = names[0]!.replace(/\.[^.]+$/, '') || 'image';
  return `${base}.pdf`;
}
