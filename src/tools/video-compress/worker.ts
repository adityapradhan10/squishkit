/// <reference lib="webworker" />
import { expose, type WorkerCtx } from '../../lib/worker-rpc';
import { compress, probe, type CompressArgs } from './media';

export const api = {
  /** The video's details, and what this browser can do with it. */
  async probe(args: { key: string; file: Blob }) {
    return probe(args.key, args.file);
  },
  async compress(args: CompressArgs, ctx: WorkerCtx) {
    return compress(args, (p) => ctx.progress(p));
  },
};

expose(api);
