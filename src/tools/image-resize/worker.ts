/// <reference lib="webworker" />
import { decode, encode, resize } from '../../lib/image/codecs';
import type { FileKind } from '../../lib/tool';
import { expose, type WorkerCtx } from '../../lib/worker-rpc';
import { targetFormat, targetSize, type ResizeOptions } from './logic';

export const api = {
  async resize(args: { blob: Blob; kind: FileKind; options: ResizeOptions }, ctx: WorkerCtx) {
    const pixels = await decode(args.blob, args.kind);
    ctx.progress(0.25);
    const size = targetSize(pixels.width, pixels.height, args.options);
    const resized = await resize(pixels, size);
    ctx.progress(0.6);
    const format = targetFormat(args.kind, args.options.format);
    const blob = await encode(resized, format, args.options.quality);
    ctx.progress(1);
    return { blob, format, size, from: { width: pixels.width, height: pixels.height } };
  },
};

expose(api);
