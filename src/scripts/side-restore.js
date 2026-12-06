/**
 * Runs inline right after the sidebar markup, before the first paint (see Sidebar.astro). Every
 * group starts collapsed; this opens the current tool's group and a group named in the address
 * (#images), fills "Previously used" and "Favorites", and puts back what the previous dashboard
 * page in this tab showed (search, scroll, open groups) so switching tools never makes the
 * sidebar jump. Inlined verbatim; astro.config.ts adds its SHA-256 to the CSP, because Astro only
 * hashes inline scripts it sees before the <head> ends. src/scripts/sidebar.ts keeps the lists
 * up to date afterwards (fillMine there mirrors fill here).
 */
(function () {
  const side = document.getElementById('tools');
  const scroller = document.getElementById('side-list');
  if (!side || !scroller) return;
  const keys = JSON.parse(side.getAttribute('data-keys'));
  function read(store, key) {
    try { return JSON.parse(store.getItem(key) || 'null'); } catch { return null; }
  }
  const ids = function (v) { return Array.isArray(v) ? v.filter(function (x) { return typeof x === 'string'; }) : []; };
  const groups = side.querySelectorAll('details[data-cat]');
  const items = side.querySelectorAll('details li[data-id]');
  const here = side.querySelector('details li[data-id] [aria-current="page"]');
  const hereId = here ? here.parentElement.getAttribute('data-id') : null;
  const state = read(sessionStorage, keys.state);
  const open = {};
  if (state && Array.isArray(state.open)) state.open.forEach(function (c) { open[c] = true; });

  // Copies of the category links, in the given order.
  function fill(box, list, max) {
    const ul = box.querySelector('ul');
    ul.textContent = '';
    for (let i = 0; i < list.length && ul.children.length < max; i++) {
      const li = side.querySelector('details li[data-id="' + CSS.escape(list[i]) + '"]');
      if (!li) continue;
      const copy = li.cloneNode(true);
      copy.removeAttribute('data-id');
      ul.append(copy);
    }
    box.hidden = ul.children.length === 0;
    return ul.children.length;
  }
  const recent = side.querySelector('[data-recent]');
  const favs = side.querySelector('[data-favs]');
  fill(recent, ids(read(localStorage, keys.recent)).filter(function (id) { return id !== hereId; }), keys.max);
  favs.querySelector('[data-count]').textContent = new Intl.NumberFormat(document.documentElement.lang).format(fill(favs, ids(read(localStorage, keys.fav)), Infinity));

  const hash = location.hash.slice(1);
  groups.forEach(function (g) {
    const c = g.getAttribute('data-cat');
    g.open = !!open[c] || c === hash || (!!here && g.contains(here) && !g.hasAttribute('data-favs'));
  });

  // The previous dashboard page in this tab: same search, same scroll.
  if (state && typeof state.q === 'string' && state.q && Array.isArray(state.ids)) {
    const found = {};
    state.ids.forEach(function (id) { found[id] = true; });
    document.getElementById('side-q').value = state.q;
    items.forEach(function (li) { li.hidden = !found[li.getAttribute('data-id')]; });
    groups.forEach(function (g) {
      if (g.hasAttribute('data-favs')) { g.hidden = true; return; }
      const any = !!g.querySelector('li:not([hidden])');
      g.hidden = !any;
      if (any) g.open = true;
    });
    recent.hidden = true;
    side.querySelector('[data-empty]').hidden = state.ids.length > 0;
  }
  const target = hash && document.getElementById(hash);
  if (target && side.contains(target)) scroller.scrollTop = target.offsetTop - scroller.offsetTop;
  else if (state && typeof state.scroll === 'number') scroller.scrollTop = state.scroll;
  else if (here) {
    const a = here.getBoundingClientRect();
    const s = scroller.getBoundingClientRect();
    if (a.top < s.top || a.bottom > s.bottom) scroller.scrollTop += a.top - s.top - s.height / 3;
  }
})();
