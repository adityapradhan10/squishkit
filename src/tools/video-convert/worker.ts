/// <reference lib="webworker" />
import { expose, type WorkerCtx } from '../../lib/worker-rpc';
import { convert, probe, type ConvertArgs } from './media';

export const api = {
  /** The video's tracks, and what this browser can do with them. */
  async probe(args: { key: string; file: Blob }) {
    return probe(args.key, args.file);
  },
  async convert(args: ConvertArgs, ctx: WorkerCtx) {
    return convert(args, (p) => ctx.progress(p));
  },
};

expose(api);
