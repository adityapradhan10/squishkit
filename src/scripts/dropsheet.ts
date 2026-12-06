/** "Open this file with…" sheet for files dropped or pasted outside a tool. */
import { formatMessage } from '../i18n/format';
import { putHandoff, type HandoffItem } from '../lib/handoff';
import type { SearchItem } from '../lib/search-index';
import { sniffFile, sniffText } from '../lib/sniff';
import { acceptsKind, type Kind } from '../lib/tool';
import { loadIndex, strings } from './strings';

let dialog: HTMLDialogElement | null = null;

function build() {
  const d = document.createElement('dialog');
  d.className = 'sk-dialog drop-sheet';
  d.innerHTML = `<div class="sk-dialog-box"><h2 class="drop-sheet-title" id="drop-sheet-title"></h2><ul class="drop-sheet-list"></ul><button class="btn btn-sm drop-sheet-close" type="button"></button></div>`;
  d.setAttribute('aria-labelledby', 'drop-sheet-title');
  d.querySelector<HTMLButtonElement>('.drop-sheet-close')!.addEventListener('click', () => d.close());
  d.addEventListener('click', (e) => {
    if (e.target === d) d.close();
  });
  document.body.append(d);
  return d;
}

export async function openDropSheet(input: { files: File[] } | { text: string }) {
  const s = strings();
  dialog ??= build();
  const title = dialog.querySelector('h2')!;
  const list = dialog.querySelector('ul')!;
  dialog.querySelector('.drop-sheet-close')!.textContent = s.close;

  let kinds: Kind[];
  let unknown = false;
  let items: HandoffItem[];
  if ('files' in input) {
    const sniffed = await Promise.all(input.files.map((f) => sniffFile(f)));
    kinds = [...new Set(sniffed.filter((k): k is NonNullable<typeof k> => k !== null))];
    unknown = sniffed.includes(null);
    items = input.files.map((f) => ({ kind: 'file', name: f.name, blob: f }));
    title.textContent =
      input.files.length === 1
        ? formatMessage(s.tag, s.drop.titleFile, { file: input.files[0]!.name })
        : formatMessage(s.tag, s.drop.titleFiles, { count: input.files.length });
  } else {
    kinds = sniffText(input.text);
    items = [{ kind: 'text', text: input.text }];
    title.textContent = s.drop.titleText;
  }

  const index = await loadIndex();
  // File drops: every file must be openable. Text: the most specific kind wins, then plain text.
  const matches: SearchItem[] =
    'files' in input
      ? index.tools.filter((t) => kinds.every((k) => acceptsKind(t.accepts, k)) && (!unknown || acceptsKind(t.accepts, null)))
      : (() => {
          for (const k of kinds) {
            const m = index.tools.filter((t) => t.accepts.includes(k));
            if (m.length) return m;
          }
          return [];
        })();

  // Tools from the file's own family first (image tools for images…), then general ones like Base64.
  const family = !kinds[0] ? null : kinds[0].startsWith('image/') ? 'images' : kinds[0] === 'application/pdf' ? 'pdf' : kinds[0] === 'application/zip' ? 'files' : 'text';
  // Any-file tools (hash, encrypt, zip) come last.
  const rank = (t: SearchItem) => (t.category === family ? 0 : t.accepts.includes('*') ? 2 : 1);
  matches.sort((a, b) => rank(a) - rank(b));

  list.replaceChildren();
  if (!matches.length) {
    const li = document.createElement('li');
    li.textContent = s.drop.none;
    list.append(li);
  }
  for (const t of matches) {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'drop-sheet-item';
    b.innerHTML = `<svg class="icon" aria-hidden="true"><use href="#i-${t.category}"/></svg><span><b></b><br><small></small></span>`;
    b.querySelector('b')!.textContent = t.title;
    b.querySelector('small')!.textContent = t.short;
    b.addEventListener('click', async () => {
      const key = await putHandoff(items);
      location.href = key ? `${t.href}?in=${key}` : t.href;
    });
    li.append(b);
    list.append(li);
  }
  if (!dialog.open) dialog.showModal();
  list.querySelector('button')?.focus();
}
