/**
 * The dashboard sidebar: search, the phone drawer, the open groups, "Favorites" and the Ctrl/⌘ K
 * and "/" shortcuts. What the previous page showed is restored before the first paint by the inline
 * script in Sidebar.astro; this file saves it again when the page is left. On pages without the
 * sidebar (the landing page, about, privacy), the shortcuts open the dashboard's search instead.
 * Everything here is progressive: without it the sidebar is still a full list of links.
 */
import { favorites, SIDE_STATE, type SideState } from '../lib/storage';
import { strings } from './strings';
import type * as ToolSearch from './toolsearch';

const root = document.documentElement;
const side = document.querySelector<HTMLElement>('[data-side]');
const input = document.querySelector<HTMLInputElement>('#side-q');
const main = document.querySelector<HTMLElement>('[data-main]');
const menus = [...document.querySelectorAll<HTMLButtonElement>('[data-action="menu"]')];
const lang = root.dataset['lang'] ?? 'en';

const session = {
  read: (): SideState | null => {
    try {
      return JSON.parse(sessionStorage.getItem(SIDE_STATE) ?? 'null') as SideState | null;
    } catch {
      return null;
    }
  },
  write: (s: SideState | null) => {
    try {
      if (s) sessionStorage.setItem(SIDE_STATE, JSON.stringify(s));
      else sessionStorage.removeItem(SIDE_STATE);
    } catch {
      /* storage blocked: the next page simply starts fresh */
    }
  },
};

const shortcuts = (open: () => void) => {
  for (const b of document.querySelectorAll('[data-action="search"]')) b.addEventListener('click', open);
  document.addEventListener('keydown', (e) => {
    const t = e.target;
    const typing = t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
    if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey) && !e.altKey) {
      e.preventDefault();
      open();
    } else if (e.key === '/' && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      open();
    }
  });
};

// Open groups used to be remembered per browser; now every visit starts collapsed.
try {
  localStorage.removeItem('sk-side-open');
} catch {
  /* storage blocked */
}

if (!side || !input) {
  // Outside the dashboard: leaving it ends its carried-over state, and search opens the dashboard.
  session.write(null);
  shortcuts(() => location.assign(`/${lang}/tools/#search`));
} else {
  const groups = [...side.querySelectorAll<HTMLDetailsElement>('details[data-cat]')];
  const items = [...side.querySelectorAll<HTMLLIElement>('details li[data-id]')];
  const recent = side.querySelector<HTMLElement>('[data-recent]');
  const favs = side.querySelector<HTMLDetailsElement>('[data-favs]');
  const empty = side.querySelector<HTMLElement>('[data-empty]');
  const scroller = side.querySelector<HTMLElement>('.side-scroll');
  // "Previously used" and "Favorites" hold copies of the category links; they hide while searching.
  const mine = [recent, favs].filter((x) => x !== null);
  const hasLinks = (box: HTMLElement) => !!box.querySelector('li');
  // On the tools index of a phone the list is the page itself, not a drawer.
  const isDrawer = () => getComputedStyle(side).position === 'fixed';

  // ---- drawer (narrow screens) ----
  const isOpen = () => root.classList.contains('side-open');
  const setOpen = (open: boolean, moveFocus = true) => {
    root.classList.toggle('side-open', open);
    for (const b of menus) b.setAttribute('aria-expanded', String(open));
    // Keep keyboard and screen reader focus inside the drawer while it covers the page.
    if (main) main.inert = open;
    if (!moveFocus) return;
    if (open) input.focus();
    else menus.find((b) => b.offsetParent !== null)?.focus();
  };
  for (const b of menus) b.addEventListener('click', () => setOpen(!isOpen()));
  for (const s of document.querySelectorAll('[data-action="menu-close"]')) s.addEventListener('click', () => setOpen(false));
  matchMedia('(width < 64rem)').addEventListener('change', () => isOpen() && setOpen(false, false));

  // ---- open groups: everything starts collapsed; what the user opens is carried to the next page ----
  // Only groups the user opens are carried over; ones opened for them (the current tool's) are not,
  // so browsing doesn't leave a trail of open groups. A click on the summary toggles after it runs.
  let searching = !!input.value;
  const opened = new Set<string>(session.read()?.open ?? []);
  for (const g of groups) {
    g.querySelector('summary')?.addEventListener('click', () => {
      if (searching) return;
      if (g.open) opened.delete(g.dataset['cat']!);
      else opened.add(g.dataset['cat']!);
    });
  }
  const restoreOpen = () => {
    for (const g of groups) {
      g.hidden = g === favs && !hasLinks(g);
      g.open = opened.has(g.dataset['cat']!) || (g !== favs && !!g.querySelector('li[data-id] [aria-current="page"]'));
    }
  };

  // ---- favorites: the tool page's star button updates the list at once ----
  const fmt = new Intl.NumberFormat(strings().tag);
  addEventListener('sk:favorites', () => {
    if (!favs) return;
    const ul = favs.querySelector('ul')!;
    ul.replaceChildren(
      ...favorites().flatMap((id) => {
        const copy = items.find((li) => li.dataset['id'] === id)?.cloneNode(true);
        if (!(copy instanceof HTMLLIElement)) return [];
        copy.removeAttribute('data-id');
        return [copy];
      }),
    );
    const count = favs.querySelector('[data-count]');
    if (count) count.textContent = fmt.format(ul.children.length);
    if (!searching) favs.hidden = ul.children.length === 0;
  });

  // ---- search ----
  let search: Promise<typeof ToolSearch> | null = null;
  let ranked: string[] = session.read()?.ids ?? [];
  let seq = 0;
  const filter = async (q: string) => {
    const my = ++seq;
    if (!q.trim()) {
      for (const li of items) li.hidden = false;
      if (searching) restoreOpen();
      searching = false;
      if (recent) recent.hidden = !hasLinks(recent);
      if (empty) empty.hidden = true;
      ranked = [];
      return;
    }
    search ??= import('./toolsearch');
    const found = await (await search).rank(q);
    if (my !== seq) return;
    searching = true;
    const set = new Set(found);
    for (const li of items) li.hidden = !set.has(li.dataset['id']!);
    for (const g of groups) {
      if (g === favs) continue;
      const any = !!g.querySelector('li:not([hidden])');
      g.hidden = !any;
      if (any) g.open = true;
    }
    for (const box of mine) box.hidden = true;
    if (empty) empty.hidden = set.size > 0;
    ranked = found;
  };
  input.addEventListener('input', () => void filter(input.value));

  const visibleLinks = () => [...side.querySelectorAll<HTMLAnchorElement>('.side-link')].filter((a) => a.offsetParent !== null);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && ranked[0]) {
      const a = items.find((li) => li.dataset['id'] === ranked[0])?.querySelector('a');
      if (a) location.href = a.href;
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      visibleLinks()[0]?.focus();
    } else if (e.key === 'Escape') {
      if (input.value) {
        e.stopPropagation();
        input.value = '';
        void filter('');
      } else if (isOpen()) setOpen(false);
    }
  });
  // Arrow keys move through the visible links; up from the first one returns to the search box.
  side.addEventListener('keydown', (e) => {
    const a = e.target;
    if (!(a instanceof HTMLAnchorElement) || (e.key !== 'ArrowDown' && e.key !== 'ArrowUp')) return;
    e.preventDefault();
    const links = visibleLinks();
    const i = links.indexOf(a) + (e.key === 'ArrowDown' ? 1 : -1);
    if (i < 0) input.focus();
    else links[Math.min(i, links.length - 1)]?.focus();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen() && e.target !== input) setOpen(false);
  });

  // ---- Ctrl/⌘ K, "/" and the page's "Search tools" buttons ----
  const focusSearch = () => {
    if (isDrawer()) setOpen(true);
    else input.focus();
    input.select();
  };
  shortcuts(focusSearch);
  if (location.hash === '#search') {
    history.replaceState(null, '', location.pathname + location.search);
    focusSearch();
  }

  // ---- carry the search and scroll to the next page in this tab ----
  addEventListener('pagehide', () => {
    const q = input.value.trim() ? input.value : '';
    session.write({ q, ids: q ? ranked : [], scroll: scroller?.scrollTop ?? 0, open: [...opened] });
  });
}
