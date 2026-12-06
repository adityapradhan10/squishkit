/// <reference lib="webworker" />
import { expose } from '../../lib/worker-rpc';
import { csvToSql } from './logic';
import type { Options } from './options';

// papaparse loads here, never on the page itself.
export const api = {
  async run(args: { input: string; options: Options }) {
    return csvToSql(args.input, args.options);
  },
};

expose(api);
