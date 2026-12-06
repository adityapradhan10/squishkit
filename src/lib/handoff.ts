/**
 * "Send to another tool" and "drop anywhere": items are parked in IndexedDB under a random key,
 * the browser navigates to `/<lang>/<tool>/?in=<key>`, and the target takes (reads + deletes) them.
 * Entries expire after ten minutes. Nothing leaves the device.
 */
export type HandoffItem =
  | { readonly kind: 'file'; readonly name: string; readonly blob: Blob }
  | { readonly kind: 'text'; readonly text: string };

/** A file stored as bytes, for browsers whose IndexedDB refuses Blobs (Safari in private browsing). */
interface FileBytes {
  readonly kind: 'bytes';
  readonly name: string;
  readonly type: string;
  readonly bytes: ArrayBuffer;
}

interface Entry {
  key: string;
  created: number;
  items: (HandoffItem | FileBytes)[];
}

const DB = 'squishkit';
const STORE = 'handoff';
export const HANDOFF_TTL_MS = 10 * 60 * 1000;

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'key' });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('indexedDB open failed'));
  });
}

function tx<T>(db: IDBDatabase, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | undefined): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = fn(t.objectStore(STORE));
    t.oncomplete = () => resolve(req ? req.result : undefined);
    t.onerror = () => reject(t.error ?? new Error('indexedDB transaction failed'));
    t.onabort = () => reject(t.error ?? new Error('indexedDB transaction aborted'));
  });
}

function randomKey() {
  const b = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
}

async function purge(db: IDBDatabase, now: number) {
  const all = ((await tx<Entry[]>(db, 'readonly', (s) => s.getAll() as IDBRequest<Entry[]>)) ?? []);
  const stale = all.filter((e) => now - e.created > HANDOFF_TTL_MS).map((e) => e.key);
  if (stale.length) await tx(db, 'readwrite', (s) => {
      for (const k of stale) s.delete(k);
      return undefined;
    });
}

/**
 * Deletes expired entries, so a handoff nobody opened doesn't stay on disk until the next one.
 * Runs on every page, but never creates the database just to look inside it.
 */
export async function purgeExpiredHandoffs(): Promise<void> {
  try {
    if (typeof indexedDB === 'undefined') return;
    if ('databases' in indexedDB) {
      const dbs = await indexedDB.databases();
      if (!dbs.some((d) => d.name === DB)) return;
    }
    const db = await open();
    await purge(db, Date.now());
    db.close();
  } catch {
    /* storage blocked or unavailable: nothing to clean */
  }
}

const asBytes = (items: HandoffItem[]) =>
  Promise.all(
    items.map(async (i): Promise<HandoffItem | FileBytes> =>
      i.kind === 'file' ? { kind: 'bytes', name: i.name, type: i.blob.type, bytes: await i.blob.arrayBuffer() } : i,
    ),
  );

const fromStored = (items: Entry['items']): HandoffItem[] =>
  items.map((i) => (i.kind === 'bytes' ? { kind: 'file', name: i.name, blob: new Blob([i.bytes], { type: i.type }) } : i));

/** Stores items and returns the key, or null if IndexedDB is unavailable. */
export async function putHandoff(items: HandoffItem[]): Promise<string | null> {
  try {
    const db = await open();
    await purge(db, Date.now());
    const key = randomKey();
    const put = async (stored: Entry['items']) => {
      await tx(db, 'readwrite', (s) => s.put({ key, created: Date.now(), items: stored } satisfies Entry));
    };
    // Blobs are stored as they are (no copy in memory). Safari refuses them in private browsing,
    // so fall back to storing each file's bytes.
    await put(items).catch(async () => put(await asBytes(items)));
    db.close();
    return key;
  } catch {
    return null;
  }
}

/** Reads and deletes the entry. Expired or missing entries return []. */
export async function takeHandoff(key: string): Promise<HandoffItem[]> {
  try {
    const db = await open();
    const entry = await tx<Entry | undefined>(db, 'readonly', (s) => s.get(key) as IDBRequest<Entry | undefined>);
    await tx(db, 'readwrite', (s) => s.delete(key));
    await purge(db, Date.now());
    db.close();
    if (!entry || Date.now() - entry.created > HANDOFF_TTL_MS) return [];
    return fromStored(entry.items);
  } catch {
    return [];
  }
}

/** Reads `?in=` once and removes it from the URL so a reload doesn't try again. */
export function handoffKeyFromUrl(): string | null {
  const url = new URL(location.href);
  const key = url.searchParams.get('in');
  if (!key) return null;
  url.searchParams.delete('in');
  history.replaceState(history.state, '', url);
  return /^[0-9a-f]{24}$/.test(key) ? key : null;
}
