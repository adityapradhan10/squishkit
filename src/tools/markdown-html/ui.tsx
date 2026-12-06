import { useMemo, useState } from 'react';
import { Check, Choices } from '../../components/controls';
import { OutputText } from '../../components/OutputText';
import type { ToolIslandProps } from '../../lib/registry';
import { useDarkTheme } from '../../lib/use-theme';
import { useWorkerTask } from '../../lib/use-worker-task';
import { createClient } from '../../lib/worker-rpc';
import type { ShellStrings } from '../../lib/shell-strings';
import { TextShell } from '../../shells/TextShell';
import type { Messages } from './i18n/en';
import { previewDoc, target, type Direction, type Options } from './logic';
import type { api } from './worker';
import './styles.css';

const worker = createClient<typeof api>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));

interface Args {
  readonly text: string;
  readonly to: 'html' | 'markdown';
  readonly options: Options;
  readonly lang: string;
  readonly title: string;
}
interface Converted {
  readonly to: 'html' | 'markdown';
  readonly output: string;
  readonly body: string;
}

// markdown-it runs in the worker; turndown needs the page's DOMParser, so it loads on first use.
async function run(a: Args, signal: AbortSignal): Promise<Converted> {
  if (a.to === 'html') return { to: 'html', ...(await worker.call('render', { text: a.text, options: a.options, lang: a.lang, title: a.title }, { signal })) };
  const { toMarkdown } = await import('./turndown');
  return { to: 'markdown', output: toMarkdown(a.text, a.options), body: '' };
}

const EXAMPLE = `# Release notes

**Version 2.1** brings *faster* exports and a ~~beta~~ stable API.

## What changed

- Exports are 3× faster
- New \`--dry-run\` flag
  - works with every command
- Fixed: नाम वाली फ़ाइलें, 文件名 and أسماء الملفات now keep their names

| Platform | Status |
| --- | :-: |
| Linux | ✅ |
| Windows | ✅ |

> Upgrade with \`npm install tool@2.1\`.

\`\`\`js
export const answer = 42;
\`\`\`

Read more at [the changelog](https://example.com/changelog).
`;

export default function MarkdownHtml({ t, ui }: ToolIslandProps<Messages>) {
  const [direction, setDirection] = useState<Direction>('auto');
  const [o, setO] = useState<Options>({ html: false, breaks: false, linkify: true, page: false, bullet: '-' });
  const set = <K extends keyof Options>(k: K) => (v: Options[K]) => setO((p) => ({ ...p, [k]: v }));
  return (
    <TextShell
      ui={ui}
      inputs={[{ label: t.input, placeholder: t.placeholder, example: EXAMPLE, accept: 'text/markdown,text/html,.md,.markdown,.html,.htm,.txt', rows: 14 }]}
      options={
        <>
          <Choices
            label={t.direction}
            value={direction}
            onChange={setDirection}
            options={[
              { value: 'auto', label: t.auto },
              { value: 'toHtml', label: t.toHtml },
              { value: 'toMarkdown', label: t.toMarkdown },
            ]}
          />
          <div className="checks">
            {direction !== 'toMarkdown' && (
              <>
                <Check isSelected={o.linkify} onChange={set('linkify')}>
                  {t.linkify}
                </Check>
                <Check isSelected={o.breaks} onChange={set('breaks')}>
                  {t.breaks}
                </Check>
                <Check isSelected={o.html} onChange={set('html')}>
                  {t.html}
                </Check>
                <Check isSelected={o.page} onChange={set('page')}>
                  {t.page}
                </Check>
              </>
            )}
          </div>
          {direction !== 'toHtml' && (
            <Choices
              label={t.bullet}
              value={o.bullet}
              onChange={set('bullet')}
              options={[
                { value: '-', label: '- item' },
                { value: '*', label: '* item' },
              ]}
            />
          )}
        </>
      }
    >
      {([input = '']) => <Result input={input} direction={direction} o={o} t={t} ui={ui} />}
    </TextShell>
  );
}

function Result({ input, direction, o, t, ui }: { input: string; direction: Direction; o: Options; t: Messages; ui: ShellStrings }) {
  const dark = useDarkTheme();
  const args = useMemo<Args | null>(() => (input.trim() ? { text: input, to: target(input, direction), options: o, lang: ui.tag, title: t.untitled } : null), [input, direction, o, ui.tag, t.untitled]);
  const task = useWorkerTask(run, args, 15_000);
  if (!args) return <div className="panel empty">{t.empty}</div>;
  if (task.status === 'timedOut' || task.status === 'error')
    return (
      <div className="panel">
        <p className="err-msg pad" role="alert">
          {t.tooSlow}
        </p>
      </div>
    );
  const r = task.status === 'done' ? task.result : task.status === 'pending' ? task.last : null;
  if (!r) return <div className="panel empty">{ui.file.working}</div>;
  const html = r.to === 'html';
  return (
    <>
      <OutputText
        ui={ui}
        value={r.output}
        label={ui.text.output}
        fileName={html ? 'document.html' : 'document.md'}
        type={html ? 'text/html' : 'text/markdown'}
        send
        head={<span className="status-ok">{html ? t.madeHtml : t.madeMarkdown}</span>}
      />
      {html && (
        <div className="panel step">
          <div className="panel-head">
            <b>{t.preview}</b>
            <span className="field-hint">{t.previewNote}</span>
          </div>
          {/* No allow-scripts and no allow-same-origin: the preview can't run code or reach this page. */}
          <iframe className="md-preview" title={t.preview} sandbox="" srcDoc={previewDoc(r.body, dark)} />
        </div>
      )}
    </>
  );
}
