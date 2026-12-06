/// <reference lib="webworker" />
import { expose } from '../../lib/worker-rpc';
import { convert, type Direction, type Indent } from './logic';

// yaml and jsonc-parser load here, never on the page itself.
export const api = {
  async run(args: { input: string; direction: Direction; indent: Indent }) {
    return convert(args.input, args.direction, args.indent);
  },
};

expose(api);
