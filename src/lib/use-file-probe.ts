import { useEffect, useEffectEvent } from 'react';

/** Reads a picked file's details once per file (in a worker). The read is stopped when the file is replaced, and then reports nothing. */
export function useFileProbe<P>(
  { id, file }: { readonly id: string; readonly file: Blob },
  read: (args: { key: string; file: Blob }, opts: { signal: AbortSignal }) => Promise<P>,
  on: { done: (id: string, file: Blob, probe: P) => void; failed: (id: string, file: Blob, err: unknown) => void },
) {
  const start = useEffectEvent(read);
  const done = useEffectEvent(on.done);
  const failed = useEffectEvent(on.failed);
  useEffect(() => {
    const ctrl = new AbortController();
    start({ key: id, file }, { signal: ctrl.signal }).then(
      (probe) => done(id, file, probe),
      (err: unknown) => {
        if (!ctrl.signal.aborted) failed(id, file, err);
      },
    );
    return () => ctrl.abort();
  }, [id, file]);
}
