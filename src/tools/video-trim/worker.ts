/// <reference lib="webworker" />
import { expose, type WorkerCtx } from '../../lib/worker-rpc';
import { keyframeAt, probe, trim, type TrimArgs } from './media';

export const api = {
  /** What the page needs to set up the trim: container, duration, whether exact cuts work here. */
  async probe(args: { key: string; file: Blob }) {
    return probe(args.key, args.file);
  },
  /** Where a fast cut starting at `at` really starts. */
  async keyframe(args: { key: string; file: Blob; at: number }) {
    return keyframeAt(args.key, args.file, args.at);
  },
  async trim(args: TrimArgs, ctx: WorkerCtx) {
    return trim(args, (p) => ctx.progress(p));
  },
};

expose(api);
