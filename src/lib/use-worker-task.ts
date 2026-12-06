/**
 * Runs a worker call whenever its input changes and keeps the latest result. Results of older
 * calls are ignored, and stopped if they are already slow. A call that runs past `timeoutMs` (a
 * runaway regular expression, say) is stopped by terminating the worker, and reported as
 * `timedOut`; the next call starts a new one.
 */
import { useEffect, useState } from 'react';

export type TaskState<T> =
  | { status: 'idle' }
  | { status: 'pending'; last: T | null }
  | { status: 'done'; result: T }
  | { status: 'error'; error: Error }
  | { status: 'timedOut' };

/** A call still running this long when its input changes is stopped rather than waited for. */
const SUPERSEDE_MS = 250;

export function useWorkerTask<A, T>(run: (args: A, signal: AbortSignal) => Promise<T>, args: A | null, timeoutMs = 3000): TaskState<T> {
  const [state, setState] = useState<{ for: A | null; value: TaskState<T> }>({ for: null, value: { status: 'idle' } });

  useEffect(() => {
    if (args === null) return;
    let stale = false;
    let settled = false;
    let timedOut = false;
    const started = performance.now();
    const ctrl = new AbortController();
    const timer = setTimeout(() => {
      timedOut = true;
      ctrl.abort();
    }, timeoutMs);
    run(args, ctrl.signal).then(
      (result) => {
        settled = true;
        clearTimeout(timer);
        if (!stale) setState({ for: args, value: { status: 'done', result } });
      },
      (error: unknown) => {
        settled = true;
        clearTimeout(timer);
        if (stale) return;
        if (timedOut) setState({ for: args, value: { status: 'timedOut' } });
        else setState({ for: args, value: { status: 'error', error: error instanceof Error ? error : new Error(String(error)) } });
      },
    );
    return () => {
      stale = true;
      clearTimeout(timer);
      // A newer input replaces this call. If it is already slow (a runaway regular expression, say),
      // stop it so the new input doesn't queue behind it; quick calls are left to finish, so typing
      // doesn't restart the worker on every key.
      if (!settled && performance.now() - started > SUPERSEDE_MS) ctrl.abort();
    };
  }, [run, args, timeoutMs]);

  if (args === null) return { status: 'idle' };
  if (state.for !== args) return { status: 'pending', last: state.value.status === 'done' ? state.value.result : null };
  return state.value;
}
