/// <reference lib="webworker" />
import { expose } from '../../lib/worker-rpc';
import { formatSql } from './format';
import type { SqlOptions } from './logic';

// The parser is large, so it loads here and never on the page itself.
export const api = {
  async run(args: { input: string; options: SqlOptions }) {
    return formatSql(args.input, args.options);
  },
};

expose(api);
