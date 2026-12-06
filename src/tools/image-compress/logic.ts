import { formatExt, formatOf, type OutputFormat } from '../../lib/image/formats';
import type { FileKind } from '../../lib/tool';

export type FormatChoice = 'same' | OutputFormat;

export interface CompressOptions {
  format: FormatChoice;
  quality: number;
}

export const DEFAULTS: CompressOptions = { format: 'same', quality: 75 };

/** What we will write for this input. GIF/BMP etc. aren't accepted, so 'same' always resolves. */
export function targetFormat(kind: FileKind, choice: FormatChoice): OutputFormat {
  return choice === 'same' ? (formatOf(kind) ?? 'webp') : choice;
}

export function outputName(name: string, format: OutputFormat) {
  const dot = name.lastIndexOf('.');
  const base = dot > 0 ? name.slice(0, dot) : name;
  return `${base}.${formatExt[format]}`;
}

/**
 * Never hand back a bigger file in the same format: if re-encoding didn't help, the original is
 * the better result (it is already optimal for this quality).
 */
export function pickSmaller(original: number, encoded: number, sameFormat: boolean): 'original' | 'encoded' {
  return sameFormat && encoded >= original ? 'original' : 'encoded';
}
