/** The page-side handle to the shared PDF worker (see ./worker.ts). Created lazily on first call. */
import { createClient } from '../worker-rpc';
import type { api } from './worker';

export const pdfWorker = createClient<typeof api>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
