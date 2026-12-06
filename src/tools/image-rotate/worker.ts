/// <reference lib="webworker" />
import { decode, encode, ImageError, MAX_PIXELS } from '../../lib/image/codecs';
import type { FileKind } from '../../lib/tool';
import { expose, type WorkerCtx } from '../../lib/worker-rpc';
import { matrixOf, straighten, targetFormat, turnedSize, type RotateOptions } from './logic';

export const api = {
  async rotate(args: { blob: Blob; kind: FileKind; options: RotateOptions }, ctx: WorkerCtx) {
    const { options: o } = args;
    const pixels = await decode(args.blob, args.kind);
    ctx.progress(0.3);
    const turned = turnedSize(pixels.width, pixels.height, o.turn);
    const out = straighten(turned.width, turned.height, o.angle, o.corners);
    if (out.width * out.height > MAX_PIXELS) throw new ImageError('tooLarge');
    const src = new OffscreenCanvas(pixels.width, pixels.height);
    src.getContext('2d')!.putImageData(pixels, 0, 0);
    const canvas = new OffscreenCanvas(out.width, out.height);
    const g = canvas.getContext('2d', { willReadFrequently: true });
    if (!g) throw new ImageError('decode');
    g.imageSmoothingQuality = 'high';
    // Centre, straighten, then turn/flip: the image is drawn centred on the output at its own size.
    g.translate(out.width / 2, out.height / 2);
    g.rotate((o.angle * Math.PI) / 180);
    const [a, b, c, d] = matrixOf(o.turn);
    g.transform(a, b, c, d, 0, 0);
    g.drawImage(src, -pixels.width / 2, -pixels.height / 2);
    const data = g.getImageData(0, 0, out.width, out.height);
    ctx.progress(0.5);
    const format = targetFormat(args.kind, o.format);
    const blob = await encode(data, format, o.quality);
    ctx.progress(1);
    return { blob, format, width: out.width, height: out.height };
  },
};

expose(api);
