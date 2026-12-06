/// <reference lib="webworker" />
/**
 * The one PDF worker. Every PDF tool calls it, so pdf-lib (about 245 kB gzipped) is bundled once
 * and cached once, instead of once per tool.
 */
import type { FileKind } from '../tool';
import { expose, type WorkerCtx } from '../worker-rpc';
import { buildPdf, prepareImage, type PreparedImage } from './images';
import type { Options as ImageOptions } from './layout';
import { extractGroups, mergePdfs, organizePdf, type PlanPage } from './ops';

const pdfBlob = (bytes: Uint8Array) => new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' });

export const api = {
  async merge(args: { files: Blob[] }, ctx: WorkerCtx) {
    const buffers = await Promise.all(args.files.map((f) => f.arrayBuffer()));
    return pdfBlob(await mergePdfs(buffers, (f) => ctx.progress(f)));
  },

  async organize(args: { file: Blob; plan: PlanPage[] }, ctx: WorkerCtx) {
    return pdfBlob(await organizePdf(await args.file.arrayBuffer(), args.plan, (f) => ctx.progress(f)));
  },

  async split(args: { file: Blob; groups: number[][] }, ctx: WorkerCtx) {
    const parts = await extractGroups(await args.file.arrayBuffer(), args.groups, (f) => ctx.progress(f));
    return parts.map(pdfBlob);
  },

  /** Images → one PDF. JPEG and PNG go in as they are; other formats are decoded and re-encoded. */
  async fromImages(args: { files: Blob[]; kinds: FileKind[]; options: ImageOptions }, ctx: WorkerCtx) {
    const prepared: PreparedImage[] = [];
    for (const [i, f] of args.files.entries()) {
      prepared.push(await prepareImage(f, args.kinds[i]!, i));
      ctx.progress(((i + 1) / args.files.length) * 0.4);
    }
    return pdfBlob(await buildPdf(prepared, args.options, (f) => ctx.progress(0.4 + f * 0.6)));
  },
};

expose(api);
