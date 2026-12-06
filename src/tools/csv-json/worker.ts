/// <reference lib="webworker" />
import { expose } from '../../lib/worker-rpc';
import { convert } from './logic';
import type { Options } from './options';

// papaparse and jsonc-parser load here, never on the page itself.
export const api = {
  async run(args: { input: string; options: Options }) {
    return convert(args.input, args.options);
  },
};

expose(api);
