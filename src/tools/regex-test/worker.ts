/// <reference lib="webworker" />
import { expose } from '../../lib/worker-rpc';
import { runRegex } from './logic';

// Runs here so a runaway regular expression can be stopped without freezing the page.
export const api = {
  async run(args: { pattern: string; flags: string; text: string; replacement: string | null }) {
    return runRegex(args.pattern, args.flags, args.text, args.replacement);
  },
};

expose(api);
