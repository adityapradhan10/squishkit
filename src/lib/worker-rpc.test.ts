import { describe, expect, it } from 'vitest';
import { createClient, expose, WorkerError, type WorkerCtx } from './worker-rpc';

/** A stand-in Worker: each call answers after `args.ms`, in its own time, like a real one would. */
class FakeWorker {
  onmessage: ((e: MessageEvent) => void) | null = null;
  onerror: ((e: ErrorEvent) => void) | null = null;
  terminated = false;
  static made = 0;
  constructor() {
    FakeWorker.made++;
  }
  postMessage(req: { id: number; args: { ms: number; value: string } }) {
    setTimeout(() => {
      if (!this.terminated) this.onmessage?.({ data: { id: req.id, result: req.args.value } } as MessageEvent);
    }, req.args.ms);
  }
  terminate() {
    this.terminated = true;
  }
}

type Api = { echo: (args: { ms: number; value: string }, ctx: WorkerCtx) => Promise<string> };
const client = () => createClient<Api>(() => new FakeWorker() as unknown as Worker);

describe('worker client', () => {
  it('cancelling one call leaves the others to finish on a fresh worker', async () => {
    const w = client();
    const slow = new AbortController();
    const a = w.call('echo', { ms: 50, value: 'a' }, { signal: slow.signal });
    const b = w.call('echo', { ms: 10, value: 'b' });
    const made = FakeWorker.made;
    slow.abort();
    await expect(a).rejects.toMatchObject({ name: 'AbortError' });
    await expect(b).resolves.toBe('b');
    expect(FakeWorker.made).toBe(made + 1);
  });

  it('a signal that outlives its call does not cancel later calls', async () => {
    const w = client();
    const ctrl = new AbortController();
    await expect(w.call('echo', { ms: 1, value: 'first' }, { signal: ctrl.signal })).resolves.toBe('first');
    const later = w.call('echo', { ms: 20, value: 'later' });
    ctrl.abort();
    await expect(later).resolves.toBe('later');
  });
});

describe('worker errors', () => {
  it('carry their code and flat detail across the boundary', async () => {
    class CodedError extends Error {
      readonly code = 'tooLarge';
      readonly detail = { index: 2, file: 'a.png', nested: { no: 1 } };
      constructor() {
        super('tooLarge:2');
        this.name = 'CodedError';
      }
    }
    // A worker whose "inside" runs expose() against a fake global scope.
    class LoopbackWorker {
      onmessage: ((e: MessageEvent) => void) | null = null;
      onerror: ((e: ErrorEvent) => void) | null = null;
      private inside: ((e: MessageEvent) => void) | null = null;
      constructor() {
        const scope = { postMessage: (data: unknown) => queueMicrotask(() => this.onmessage?.({ data } as MessageEvent)), onmessage: null as ((e: MessageEvent) => void) | null };
        const saved = (globalThis as { self?: unknown }).self;
        (globalThis as { self?: unknown }).self = scope;
        expose({ fail: () => Promise.reject(new CodedError()), plain: () => Promise.reject(new Error('boom')) });
        (globalThis as { self?: unknown }).self = saved;
        this.inside = scope.onmessage;
      }
      postMessage(req: unknown) {
        queueMicrotask(() => this.inside?.({ data: req } as MessageEvent));
      }
      terminate() {}
    }
    type Api = { fail: () => Promise<never>; plain: () => Promise<never> };
    const w = createClient<Api>(() => new LoopbackWorker() as unknown as Worker);
    const err = await w.call('fail', undefined as never).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(WorkerError);
    expect(err).toMatchObject({ name: 'CodedError', code: 'tooLarge', detail: { index: 2, file: 'a.png' } });
    expect((err as WorkerError).detail).not.toHaveProperty('nested');
    const plain = await w.call('plain', undefined as never).catch((e: unknown) => e);
    expect(plain).toMatchObject({ name: 'Error', message: 'boom', code: undefined, detail: undefined });
  });
});
