/// <reference lib="webworker" />
import { expose } from '../../lib/worker-rpc';
import { compareCsv, type Comparison } from './logic';

export const api = {
  async compare(input: Comparison) {
    return compareCsv(input);
  },
};

expose(api);
