/**
 * Runs on every page. Tiny on purpose: tool search and the drop sheet are loaded on first use.
 */
import { purgeExpiredHandoffs } from '../lib/handoff';
import { isFavorite, pushRecent, toggleFavorite } from '../lib/storage';
import './sidebar';
import { isMac, strings } from './strings';

const root = document.documentElement;

// ---- expired "send to" files: cleaned on every page, once the page is idle ----
(window.requestIdleCallback ?? ((fn: () => void) => setTimeout(fn, 2000)))(() => void purgeExpiredHandoffs());

// ---- theme ----
for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-action="theme"]')) {
  const sync = () => btn.setAttribute('aria-pressed', String(root.dataset['theme'] === 'dark'));
  sync();
  btn.addEventListener('click', () => {
    const next = root.dataset['theme'] === 'dark' ? 'light' : 'dark';
    root.dataset['theme'] = next;
    // stored raw (not JSON) so the inline head script can read it without parsing
    try {
      localStorage.setItem('sk-theme', next);
    } catch {
      /* ignore */
    }
    sync();
  });
}

// ---- language: remember an explicit choice for the root redirect ----
for (const a of document.querySelectorAll<HTMLAnchorElement>('a[data-lang]')) {
  a.addEventListener('click', () => {
    try {
      localStorage.setItem('sk-lang', a.dataset['lang'] ?? '');
    } catch {
      /* ignore */
    }
  });
}

// ---- menus: close <details> menus on outside click / Escape ----
document.addEventListener('click', (e) => {
  for (const d of document.querySelectorAll<HTMLDetailsElement>('details[data-menu][open]')) {
    if (!d.contains(e.target as Node)) d.open = false;
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  for (const d of document.querySelectorAll<HTMLDetailsElement>('details[data-menu][open]')) {
    d.open = false;
    d.querySelector('summary')?.focus();
  }
});

// ---- modifier key labels ----
if (isMac()) for (const el of document.querySelectorAll('[data-mod]')) el.textContent = '⌘';

// ---- drop or paste anywhere ----
let depth = 0;
const hasFiles = (e: DragEvent) => e.dataTransfer?.types.includes('Files') ?? false;
const toolOwnsDrops = () => root.dataset['dropOwner'] === 'tool';
window.addEventListener('dragenter', (e) => {
  if (!hasFiles(e)) return;
  depth++;
  root.classList.add('is-dragging');
});
window.addEventListener('dragleave', () => {
  if (--depth <= 0) {
    depth = 0;
    root.classList.remove('is-dragging');
  }
});
window.addEventListener('dragover', (e) => {
  if (hasFiles(e)) e.preventDefault();
});
window.addEventListener('drop', (e) => {
  depth = 0;
  root.classList.remove('is-dragging');
  if (!hasFiles(e) || toolOwnsDrops()) return;
  e.preventDefault();
  const files = [...(e.dataTransfer?.files ?? [])];
  if (files.length) void import('./dropsheet').then((m) => m.openDropSheet({ files }));
});
window.addEventListener('paste', (e) => {
  if (toolOwnsDrops()) return;
  const t = e.target;
  if (t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA)$/.test(t.tagName))) return;
  const files = [...(e.clipboardData?.files ?? [])];
  const text = e.clipboardData?.getData('text/plain') ?? '';
  if (!files.length && !text.trim()) return;
  e.preventDefault();
  void import('./dropsheet').then((m) => m.openDropSheet(files.length ? { files } : { text }));
});
for (const input of document.querySelectorAll<HTMLInputElement>('input[type="file"][data-pick]')) {
  input.addEventListener('change', () => {
    const files = [...(input.files ?? [])];
    input.value = '';
    if (files.length) void import('./dropsheet').then((m) => m.openDropSheet({ files }));
  });
}

// ---- tool page: favorite + recents ----
const toolId = document.body.dataset['tool'];
if (toolId) {
  pushRecent(toolId);
  for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-action="fav"]')) {
    const label = btn.querySelector('[data-label]');
    const sync = (on: boolean) => {
      btn.setAttribute('aria-pressed', String(on));
      if (label) label.textContent = on ? strings().favorited : strings().favorite;
    };
    sync(isFavorite(toolId));
    btn.addEventListener('click', () => {
      sync(toggleFavorite(toolId));
      dispatchEvent(new Event('sk:favorites'));
    });
  }
}

// ---- live counter of requests to other origins (honest: counts what the browser actually fetched) ----
const counter = document.querySelector('[data-thirdparty]');
if (counter && 'PerformanceObserver' in window) {
  const fmt = new Intl.NumberFormat(strings().tag);
  let n = 0;
  const count = (entries: PerformanceEntryList) => {
    for (const e of entries) {
      try {
        const u = new URL(e.name);
        if ((u.protocol === 'http:' || u.protocol === 'https:') && u.origin !== location.origin) n++;
      } catch {
        /* data: or blob: URLs */
      }
    }
    counter.textContent = fmt.format(n);
  };
  count(performance.getEntriesByType('resource'));
  new PerformanceObserver((l) => count(l.getEntries())).observe({ type: 'resource', buffered: false });
}

// ---- offline: register the service worker (runtime caching only, see astro.config.ts) ----
// Files this page loaded before the worker took control are added to its caches here, so a tool
// really does work offline after one visit.
async function keepThisPage() {
  try {
    const pages = await caches.open('pages');
    const here = location.origin + location.pathname;
    if (!(await pages.match(here))) {
      // fetch + put (not add): a 404 page must not be kept, and add() logs an error for it.
      const res = await fetch(here);
      if (!res.ok) return;
      await pages.put(here, res);
    }
    const assetUrls = performance
      .getEntriesByType('resource')
      .map((e) => new URL(e.name, location.href))
      .filter((u) => u.origin === location.origin && /^\/(?:_astro|fonts|vendor)\//.test(u.pathname))
      .map((u) => u.href);
    const assets = await caches.open('assets');
    await Promise.all(
      assetUrls.map(async (u) => {
        if (await assets.match(u)) return;
        const res = await fetch(u).catch(() => null);
        if (res?.ok) await assets.put(u, res);
      }),
    );
    root.dataset['offlineReady'] = '';
  } catch {
    /* Cache storage unavailable (private mode, quota): the site still works online. */
  }
}
if ('serviceWorker' in navigator && 'caches' in window) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then(keepThisPage)
      .catch(() => undefined);
  });
}

// ---- static before/after sliders (home demo); tool pages use the React Compare component ----
for (const wrap of document.querySelectorAll<HTMLElement>('[data-compare]')) {
  const range = wrap.querySelector<HTMLInputElement>('input[type="range"]');
  if (!range) continue;
  const set = () => wrap.style.setProperty('--split', `${range.value}%`);
  range.addEventListener('input', set);
  set();
}
