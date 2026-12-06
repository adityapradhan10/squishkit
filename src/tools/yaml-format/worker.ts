/// <reference lib="webworker" />
import { expose } from '../../lib/worker-rpc';
import { format } from './logic';
import type { Options } from './options';

// yaml loads here, never on the page itself.
export const api = {
  async run(args: { input: string; options: Options }) {
    return format(args.input, args.options);
  },
};

expose(api);
