/**
 * localStorage wrapped in try/catch: private modes, blocked storage and quota errors must never
 * break a tool. Everything here is a convenience and degrades to "nothing remembered".
 */
export function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function writeJson(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export const FAV = 'sk-favorites';
export const RECENT = 'sk-recent';
const MAX_FAV = 50;
const MAX_RECENT = 8;

const ids = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

export const favorites = () => ids(readJson(FAV, []));
export const recents = () => ids(readJson(RECENT, []));

export function isFavorite(id: string) {
  return favorites().includes(id);
}

/** Returns the new state. */
export function toggleFavorite(id: string): boolean {
  const list = favorites();
  const on = !list.includes(id);
  writeJson(FAV, on ? [id, ...list].slice(0, MAX_FAV) : list.filter((x) => x !== id));
  return on;
}

export function pushRecent(id: string) {
  writeJson(RECENT, [id, ...recents().filter((x) => x !== id)].slice(0, MAX_RECENT));
}

/** The sidebar's state carried between pages of one tab (sessionStorage). */
export const SIDE_STATE = 'sk-side';
/** How many tools "Previously used" lists. */
export const MAX_RECENT_SHOWN = 5;
/** What the sidebar carries to the next page so switching tools feels like one screen. */
export interface SideState {
  /** Search text and the ids it matched, best first. */
  q: string;
  ids: string[];
  scroll: number;
  /** Groups the user opened (category ids, or "favorites"). Everything else starts collapsed. */
  open: string[];
}
