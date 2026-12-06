/// <reference lib="webworker" />
import { expose, type WorkerCtx } from '../../lib/worker-rpc';
import { hashChunks } from './hasher';
import type { Algo } from './logic';

const CHUNK = 4 * 1024 * 1024;

async function* slices(file: Blob) {
  for (let at = 0; at < file.size; at += CHUNK) yield new Uint8Array(await file.slice(at, at + CHUNK).arrayBuffer());
}

export const api = {
  async hash(args: { algos: Algo[]; text?: string; file?: Blob }, ctx: WorkerCtx) {
    if (args.file) {
      const size = args.file.size;
      return hashChunks(args.algos, slices(args.file), (n) => ctx.progress(size ? n / size : 1));
    }
    return hashChunks(args.algos, [new TextEncoder().encode(args.text ?? '')]);
  },
};

expose(api);
