/// <reference lib="webworker" />
import type { FileKind } from '../../lib/tool';
import { expose } from '../../lib/worker-rpc';
import { strip, type StripOptions } from './logic';

export const api = {
  async strip(args: { blob: Blob; kind: FileKind; options: StripOptions }) {
    const { bytes, report } = strip(new Uint8Array(await args.blob.arrayBuffer()), args.kind, args.options);
    return { blob: new Blob([bytes as Uint8Array<ArrayBuffer>], { type: args.kind }), report };
  },
};

expose(api);
