/**
 * Minimal JPEG header reading, DOM-free. Only what tools need without decoding pixels.
 */

/**
 * The EXIF orientation (1–8) of a JPEG, or 1 when there is none or it can't be read.
 * Phones store photos sideways and set this flag instead of rotating the pixels.
 */
export function jpegOrientation(bytes: Uint8Array): number {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return 1;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let i = 2;
  while (i + 4 <= bytes.length) {
    if (bytes[i] !== 0xff) return 1;
    const marker = bytes[i + 1]!;
    if (marker === 0xff) {
      i++; // fill byte
      continue;
    }
    if (marker === 0xda || marker === 0xd9) return 1; // image data starts: no EXIF before it
    const len = view.getUint16(i + 2);
    if (len < 2) return 1;
    const start = i + 4;
    if (marker === 0xe1 && len >= 16 && view.getUint32(start) === 0x45786966 && view.getUint16(start + 4) === 0) {
      const o = tiffOrientation(view, start + 6, Math.min(bytes.length, start + len - 2));
      if (o) return o;
    }
    i = start + len - 2;
  }
  return 1;
}

function tiffOrientation(view: DataView, tiff: number, end: number): number | null {
  if (tiff + 8 > end) return null;
  const order = view.getUint16(tiff);
  const le = order === 0x4949;
  if (!le && order !== 0x4d4d) return null;
  if (view.getUint16(tiff + 2, le) !== 42) return null;
  const ifd = tiff + view.getUint32(tiff + 4, le);
  if (ifd + 2 > end) return null;
  const count = view.getUint16(ifd, le);
  for (let k = 0; k < count; k++) {
    const e = ifd + 2 + k * 12;
    if (e + 12 > end) return null;
    if (view.getUint16(e, le) === 0x0112) {
      const v = view.getUint16(e + 8, le);
      return v >= 1 && v <= 8 ? v : null;
    }
  }
  return null;
}

/** Orientations 5–8 swap width and height when shown. */
export const swapsSides = (orientation: number) => orientation >= 5 && orientation <= 8;

type OrientationSlot =
  { readonly at: 'value'; readonly pos: number; readonly le: boolean } | { readonly at: 'insert'; readonly pos: number } | null;

/** Where a JPEG's orientation value lives, or where a new EXIF block can go; null if the file has EXIF without an orientation entry, or isn't a JPEG we understand. */
function orientationSlot(bytes: Uint8Array): OrientationSlot {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let insert = 2;
  let i = 2;
  while (i + 4 <= bytes.length) {
    if (bytes[i] !== 0xff) return null;
    const marker = bytes[i + 1]!;
    if (marker === 0xff) {
      i++;
      continue;
    }
    if (marker === 0xda || marker === 0xd9) return { at: 'insert', pos: insert };
    const len = view.getUint16(i + 2);
    if (len < 2 || i + 2 + len > bytes.length) return null;
    const start = i + 4;
    // JFIF (APP0) must stay first, so a new EXIF block goes after it.
    if (marker === 0xe0 && i === insert) insert = start + len - 2;
    if (marker === 0xe1 && len >= 16 && view.getUint32(start) === 0x45786966 && view.getUint16(start + 4) === 0) {
      const end = start + len - 2;
      const tiff = start + 6;
      const order = view.getUint16(tiff);
      const le = order === 0x4949;
      if ((!le && order !== 0x4d4d) || view.getUint16(tiff + 2, le) !== 42) return null;
      const ifd = tiff + view.getUint32(tiff + 4, le);
      if (ifd + 2 > end) return null;
      const count = view.getUint16(ifd, le);
      for (let k = 0; k < count; k++) {
        const e = ifd + 2 + k * 12;
        if (e + 12 > end) return null;
        if (view.getUint16(e, le) === 0x0112) return view.getUint16(e + 2, le) === 3 ? { at: 'value', pos: e + 8, le } : null;
      }
      return null;
    }
    i = start + len - 2;
  }
  return null;
}

/**
 * A copy of the JPEG with its EXIF orientation set to `orientation` (1–8). The compressed image data
 * is not touched, so this is lossless. Adds a minimal EXIF block when the file has none. Returns
 * null when it can't be done safely (EXIF without an orientation entry, or an unreadable header).
 */
export function setJpegOrientation(bytes: Uint8Array, orientation: number): Uint8Array<ArrayBuffer> | null {
  if (!Number.isInteger(orientation) || orientation < 1 || orientation > 8) return null;
  const slot = orientationSlot(bytes);
  if (!slot) return null;
  if (slot.at === 'value') {
    const out = bytes.slice();
    new DataView(out.buffer).setUint16(slot.pos, orientation, slot.le);
    return out;
  }
  if (orientation === 1) return bytes.slice();
  // APP1: "Exif\0\0" + big-endian TIFF header + IFD0 with one SHORT entry (0x0112) + no next IFD.
  const tiff = [0x4d, 0x4d, 0, 42, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, orientation, 0, 0, 0, 0, 0, 0];
  const body = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff];
  const seg = [0xff, 0xe1, (body.length + 2) >> 8, (body.length + 2) & 0xff, ...body];
  const out = new Uint8Array(bytes.length + seg.length);
  out.set(bytes.subarray(0, slot.pos));
  out.set(seg, slot.pos);
  out.set(bytes.subarray(slot.pos), slot.pos + seg.length);
  return out;
}

/** Stored width and height from the JPEG's frame header (before EXIF orientation), or null. */
export function jpegSize(bytes: Uint8Array): { width: number; height: number } | null {
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let i = 2;
  while (i + 4 <= bytes.length) {
    if (bytes[i] !== 0xff) return null;
    const marker = bytes[i + 1]!;
    if (marker === 0xff) {
      i++;
      continue;
    }
    if (marker === 0xda || marker === 0xd9) return null;
    const len = view.getUint16(i + 2);
    if (len < 2) return null;
    // SOF0–SOF15, except DHT (C4), JPG (C8) and DAC (CC).
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      if (i + 9 > bytes.length) return null;
      return { height: view.getUint16(i + 5), width: view.getUint16(i + 7) };
    }
    i += 2 + len;
  }
  return null;
}
