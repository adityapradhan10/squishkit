/// <reference lib="webworker" />
import { expose, type WorkerCtx } from '../../lib/worker-rpc';
import { convert, probe, type ConvertArgs } from './media';

export const api = {
  /** What a file holds, and what this browser can do with it. */
  async probe({ file }: { file: Blob }) {
    return probe(file);
  },
  async convert(args: ConvertArgs, ctx: WorkerCtx) {
    return convert(args, (p) => ctx.progress(p));
  },
};

expose(api);
