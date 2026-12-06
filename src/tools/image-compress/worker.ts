/// <reference lib="webworker" />
import { decode, encode } from '../../lib/image/codecs';
import { strip } from '../../lib/image/strip';
import type { FileKind } from '../../lib/tool';
import { expose, type WorkerCtx } from '../../lib/worker-rpc';
import { pickSmaller, targetFormat, type FormatChoice } from './logic';

/** The original with every metadata block dropped (orientation and colour profile kept), or null. */
async function cleanOriginal(blob: Blob, kind: FileKind): Promise<Blob | null> {
  if (kind !== 'image/jpeg' && kind !== 'image/png' && kind !== 'image/webp') return null;
  try {
    const { bytes } = strip(new Uint8Array(await blob.arrayBuffer()), kind, { keepIcc: true, keepOrientation: true });
    return new Blob([bytes as Uint8Array<ArrayBuffer>], { type: kind });
  } catch {
    return null;
  }
}

export const api = {
  async compress(args: { blob: Blob; kind: FileKind; format: FormatChoice; quality: number }, ctx: WorkerCtx) {
    const format = targetFormat(args.kind, args.format);
    ctx.progress(0.05);
    const pixels = await decode(args.blob, args.kind);
    ctx.progress(0.3);
    const out = await encode(pixels, format, args.quality);
    ctx.progress(1);
    const same = format === targetFormat(args.kind, 'same');
    // The original can only be kept with its metadata (GPS, camera…) removed, as the page promises.
    // Formats we can't strip losslessly (AVIF) always get the re-encoded file.
    const original = same ? await cleanOriginal(args.blob, args.kind) : null;
    const choice = original ? pickSmaller(original.size, out.size, true) : 'encoded';
    return { blob: choice === 'original' && original ? original : out, kept: choice === 'original', format, width: pixels.width, height: pixels.height };
  },
};

expose(api);
