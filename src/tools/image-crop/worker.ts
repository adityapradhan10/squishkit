/// <reference lib="webworker" />
import { decode, encode, ImageError } from '../../lib/image/codecs';
import type { FileKind } from '../../lib/tool';
import { expose, type WorkerCtx } from '../../lib/worker-rpc';
import { scaleRect, targetFormat, type CropOptions, type Rect } from './logic';

export const api = {
  /** `rect` was chosen on a view of `viewW`×`viewH`; null means the whole image. */
  async crop(args: { blob: Blob; kind: FileKind; rect: Rect | null; viewW: number; viewH: number; options: CropOptions }, ctx: WorkerCtx) {
    const pixels = await decode(args.blob, args.kind);
    ctx.progress(0.3);
    const r = args.rect
      ? scaleRect(args.rect, args.viewW, args.viewH, pixels.width, pixels.height)
      : { x: 0, y: 0, w: pixels.width, h: pixels.height };
    const canvas = new OffscreenCanvas(r.w, r.h);
    const g = canvas.getContext('2d', { willReadFrequently: true });
    if (!g) throw new ImageError('decode');
    g.putImageData(pixels, -r.x, -r.y, r.x, r.y, r.w, r.h);
    const { shape, radius } = args.options;
    if (shape !== 'rect') {
      // Keep only what is inside the shape; the rest becomes transparent.
      g.globalCompositeOperation = 'destination-in';
      g.beginPath();
      if (shape === 'circle') g.ellipse(r.w / 2, r.h / 2, r.w / 2, r.h / 2, 0, 0, Math.PI * 2);
      else g.roundRect(0, 0, r.w, r.h, (Math.min(r.w, r.h) * Math.min(50, Math.max(1, radius))) / 100);
      g.fill();
    }
    const out = g.getImageData(0, 0, r.w, r.h);
    ctx.progress(0.5);
    const format = targetFormat(args.kind, args.options.format, shape);
    const blob = await encode(out, format, args.options.quality);
    ctx.progress(1);
    return { blob, format, width: r.w, height: r.h };
  },
};

expose(api);
