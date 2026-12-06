/**
 * Image format helpers that are safe to import anywhere (no codecs). Tool UIs and logic import
 * from here; only workers import `./codecs`, so codec chunks never end up in a page bundle.
 */
import type { FileKind } from '../tool';

export type OutputFormat = 'jpeg' | 'webp' | 'avif' | 'png';

export const formatMime: Record<OutputFormat, FileKind> = {
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  avif: 'image/avif',
  png: 'image/png',
};
export const formatExt: Record<OutputFormat, string> = { jpeg: 'jpg', webp: 'webp', avif: 'avif', png: 'png' };

/** The output format that matches an input kind, if we can write it. */
export function formatOf(kind: FileKind): OutputFormat | null {
  return kind === 'image/jpeg' ? 'jpeg' : kind === 'image/webp' ? 'webp' : kind === 'image/avif' ? 'avif' : kind === 'image/png' ? 'png' : null;
}

/** Browsers cap canvas area; refuse early with a clear error instead of crashing the tab. */
export const MAX_PIXELS = 100_000_000;

export class ImageError extends Error {
  constructor(public readonly code: 'decode' | 'tooLarge' | 'encode') {
    super(code);
    this.name = 'ImageError';
  }
}
