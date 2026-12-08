/// <reference lib="webworker" />
import { expose, type WorkerCtx } from '../../lib/worker-rpc';
import { extract, probe, type ExtractArgs } from './media';

export const api = {
  /** The audio tracks of the file, and what this browser can do with them. */
  async probe(args: { key: string; file: Blob }) {
    return probe(args.key, args.file);
  },
  async extract(args: ExtractArgs, ctx: WorkerCtx) {
    return extract(args, (p) => ctx.progress(p));
  },
};

expose(api);
