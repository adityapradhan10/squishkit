/**
 * Tiny typed RPC over postMessage, with progress and cancel. No dependency.
 *
 *   // worker.ts
 *   export const api = { async run(args: A, ctx: WorkerCtx) { ctx.progress(0.5); return result; } };
 *   expose(api);
 *   // ui.tsx
 *   const w = createClient<typeof api>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
 *   await w.call('run', args, { signal, onProgress });
 *
 * Cancelling terminates the worker (the only reliable way to stop WASM mid-run); the next call
 * starts a fresh one.
 */
export interface WorkerCtx {
  progress(fraction: number): void;
}

type Api = Record<string, (args: never, ctx: WorkerCtx) => Promise<unknown>>;

type Req = { id: number; method: string; args: unknown };
/** Numbers and strings only, so it always survives structured cloning. */
export type ErrorDetail = Readonly<Record<string, string | number>>;
type SentError = { name: string; message: string; code?: string; detail?: ErrorDetail };
type Res = { id: number; progress?: number; result?: unknown; error?: SentError };

/** An error's `code` (a string) and `detail` (flat numbers/strings) cross the worker boundary. */
function serializeError(err: unknown): SentError {
  const e = err instanceof Error ? err : new Error(String(err));
  const out: SentError = { name: e.name, message: e.message };
  const { code, detail } = e as { code?: unknown; detail?: unknown };
  if (typeof code === 'string') out.code = code;
  if (detail && typeof detail === 'object') {
    const flat = Object.entries(detail).filter(([, v]) => typeof v === 'string' || typeof v === 'number');
    if (flat.length) out.detail = Object.fromEntries(flat) as ErrorDetail;
  }
  return out;
}

function transferables(value: unknown, out: Transferable[] = [], depth = 0): Transferable[] {
  if (depth > 4 || value === null || typeof value !== 'object') return out;
  if (value instanceof ArrayBuffer) out.push(value);
  else if (ArrayBuffer.isView(value) && value.buffer instanceof ArrayBuffer) out.push(value.buffer);
  else if (typeof ImageBitmap !== 'undefined' && value instanceof ImageBitmap) out.push(value);
  else if (Array.isArray(value)) for (const v of value) transferables(v, out, depth + 1);
  else if (!(value instanceof Blob)) for (const v of Object.values(value)) transferables(v, out, depth + 1);
  return [...new Set(out)];
}

/** Call inside the worker module. */
export function expose(api: Api) {
  const scope = self as unknown as DedicatedWorkerGlobalScope;
  scope.onmessage = async (e: MessageEvent<Req>) => {
    const { id, method, args } = e.data;
    const fn = api[method];
    const ctx: WorkerCtx = { progress: (p) => scope.postMessage({ id, progress: p } satisfies Res) };
    try {
      if (!fn) throw new Error(`Unknown method ${method}`);
      const result = await fn(args as never, ctx);
      scope.postMessage({ id, result } satisfies Res, transferables(result));
    } catch (err) {
      scope.postMessage({ id, error: serializeError(err) } satisfies Res);
    }
  };
}

export class WorkerError extends Error {
  constructor(
    name: string,
    message: string,
    readonly code?: string,
    readonly detail?: ErrorDetail,
  ) {
    super(message);
    this.name = name;
  }
}

type Args<F> = F extends (args: infer A, ctx: WorkerCtx) => Promise<unknown> ? A : never;
type Result<F> = F extends (args: never, ctx: WorkerCtx) => Promise<infer R> ? R : never;

export interface CallOptions {
  signal?: AbortSignal;
  onProgress?: (fraction: number) => void;
  transfer?: Transferable[];
}

/**
 * Two independent clients on the same worker module: cancelling a call in one (a read that is no
 * longer needed, say) never stops a run in the other.
 */
export function createClients<A extends Api>(start: () => Worker) {
  return [createClient<A>(start), createClient<A>(start)] as const;
}

export function createClient<A extends Api>(factory: () => Worker) {
  let worker: Worker | null = null;
  let seq = 0;
  interface Call {
    req: Req;
    transfer: Transferable[];
    resolve: (v: unknown) => void;
    reject: (e: unknown) => void;
    onProgress?: (p: number) => void;
    /** Removes the abort listener once the call is settled. */
    done: () => void;
  }
  const pending = new Map<number, Call>();

  const settle = (id: number) => {
    const c = pending.get(id);
    pending.delete(id);
    c?.done();
    return c;
  };
  const fail = (err: unknown) => {
    for (const id of [...pending.keys()]) settle(id)?.reject(err);
  };
  const ensure = () => {
    if (worker) return worker;
    const w = factory();
    w.onmessage = (e: MessageEvent<Res>) => {
      const p = pending.get(e.data.id);
      if (!p) return;
      if (e.data.progress !== undefined) return p.onProgress?.(e.data.progress);
      settle(e.data.id);
      if (e.data.error) p.reject(new WorkerError(e.data.error.name, e.data.error.message, e.data.error.code, e.data.error.detail));
      else p.resolve(e.data.result);
    };
    w.onerror = (e) => {
      e.preventDefault();
      terminate();
      fail(new WorkerError('WorkerCrashed', e.message || 'The worker stopped unexpectedly'));
    };
    worker = w;
    return w;
  };
  const terminate = () => {
    worker?.terminate();
    worker = null;
  };
  /**
   * Cancelling one call has to stop the worker (WASM can't be interrupted otherwise). The other
   * calls it was holding are sent again to a fresh worker, unless their data was transferred away.
   */
  const cancel = (id: number) => {
    const c = settle(id);
    if (!c) return;
    terminate();
    c.reject(new DOMException('Cancelled', 'AbortError'));
    for (const [other, o] of [...pending]) {
      if (o.transfer.length) settle(other)?.reject(new DOMException('Cancelled', 'AbortError'));
      else ensure().postMessage(o.req);
    }
  };

  return {
    call<M extends keyof A & string>(method: M, args: Args<A[M]>, opts: CallOptions = {}): Promise<Result<A[M]>> {
      return new Promise((resolve, reject) => {
        if (opts.signal?.aborted) return reject(new DOMException('Cancelled', 'AbortError'));
        const id = ++seq;
        const onAbort = () => cancel(id);
        const signal = opts.signal;
        signal?.addEventListener('abort', onAbort, { once: true });
        const req: Req = { id, method, args };
        const transfer = opts.transfer ?? [];
        pending.set(id, {
          req,
          transfer,
          resolve: resolve as (v: unknown) => void,
          reject,
          ...(opts.onProgress && { onProgress: opts.onProgress }),
          done: () => signal?.removeEventListener('abort', onAbort),
        });
        ensure().postMessage(req, transfer);
      });
    },
    terminate,
  };
}
