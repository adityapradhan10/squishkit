import { Fragment, useCallback, useMemo, useState } from 'react';
import { Check, TextInput } from '../../components/controls';
import { OutputText } from '../../components/OutputText';
import { formatMessage } from '../../i18n/format';
import type { ToolIslandProps } from '../../lib/registry';
import { useWorkerTask } from '../../lib/use-worker-task';
import { createClient } from '../../lib/worker-rpc';
import { TextShell } from '../../shells/TextShell';
import type { ShellStrings } from '../../lib/shell-strings';
import type { Messages } from './i18n/en';
import { flagList, MAX_MATCHES, normalizeFlags, segments, type Flag } from './logic';
import type { api } from './worker';
import './styles.css';

const worker = createClient<typeof api>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
const EXAMPLE = 'Order #1042 shipped 2024-12-04 to ada@example.com\nOrder #1043 pending, contact grace@example.org\nरिफ़ंड #1044 — 2024-12-05';
/** The highlighted view stops here; the match table still covers everything. */
const SHOW_MAX = 50_000;

type Args = { pattern: string; flags: string; text: string; replacement: string | null };

export default function RegexTest({ t, ui }: ToolIslandProps<Messages>) {
  const [pattern, setPattern] = useState('#(\\d+)');
  const [flags, setFlags] = useState<readonly Flag[]>(['g']);
  const [replace, setReplace] = useState(false);
  const [replacement, setReplacement] = useState('No. $1');

  const toggle = (f: Flag, on: boolean) =>
    setFlags((prev) => {
      const next = flagList.filter((x) => (x === f ? on : prev.includes(x)));
      // u and v exclude each other.
      return on && (f === 'u' || f === 'v') ? next.filter((x) => x !== (f === 'u' ? 'v' : 'u')) : next;
    });

  return (
    <TextShell
      ui={ui}
      inputs={[{ label: t.input, placeholder: t.placeholder, example: EXAMPLE, rows: 8 }]}
      options={
        <>
          <TextInput label={t.pattern} hint={formatMessage(ui.tag, t.patternHint, { example: '\\d{4}-\\d{2}' })} value={pattern} onChange={setPattern} dir="ltr" />
          <fieldset className="checks">
            <legend className="field-label">{t.flags}</legend>
            {flagList.map((f) => (
              <Check key={f} isSelected={flags.includes(f)} onChange={(on) => toggle(f, on)}>
                <code>{f}</code> {formatMessage(ui.tag, t.flagNames[f], { classes: '\\p{…}' })}
              </Check>
            ))}
          </fieldset>
          <Check isSelected={replace} onChange={setReplace}>
            {t.replaceToo}
          </Check>
          {replace && <TextInput label={t.replacement} hint={t.replacementHint} value={replacement} onChange={setReplacement} dir="ltr" />}
        </>
      }
      outputLabel={t.results}
    >
      {([text = '']) => <Result t={t} ui={ui} args={{ pattern, flags: normalizeFlags(flags), text, replacement: replace ? replacement : null }} />}
    </TextShell>
  );
}

function Result({ t, ui, args: raw }: { t: Messages; ui: ShellStrings; args: Args }) {
  // Keyed on the fields, not the object, so an equal set of inputs doesn't rerun the worker.
  const args = useMemo(() => (raw.pattern && raw.text ? raw : null), [raw.pattern, raw.flags, raw.text, raw.replacement]);
  const run = useCallback((a: Args, signal: AbortSignal) => worker.call('run', a, { signal }), []);
  const task = useWorkerTask(run, args);
  if (!raw.pattern) return <div className="panel empty">{t.noPattern}</div>;
  if (!raw.text) return <div className="panel empty">{t.empty}</div>;
  if (task.status === 'timedOut' || task.status === 'error')
    return (
      <div className="panel">
        <p className="err-msg pad" role="alert">
          {t.timeout}
        </p>
      </div>
    );
  const r = task.status === 'done' ? task.result : task.status === 'pending' ? task.last : null;
  if (!r) return <div className="panel empty">{ui.file.working}</div>;
  if (!r.ok)
    return (
      <div className="panel">
        <p className="err-msg pad" role="alert">
          {t.badPattern} <code dir="ltr">{r.error}</code>
        </p>
      </div>
    );

  const shown = raw.text.length > SHOW_MAX ? raw.text.slice(0, SHOW_MAX) : raw.text;
  const segs = segments(shown, r.matches);
  const groupCount = r.matches[0]?.groups.length ?? 0;
  const groupLabel = (i: number) => (r.groupNames[i] ? `${i + 1} · ${r.groupNames[i]}` : String(i + 1));

  return (
    <>
      <div className="panel">
        <div className="panel-head">
          <span className={r.matches.length ? 'status-ok' : undefined} data-testid="count" aria-live="polite">
            {r.truncated ? formatMessage(ui.tag, t.countCapped, { count: MAX_MATCHES }) : formatMessage(ui.tag, t.count, { count: r.matches.length })}
          </span>
        </div>
        <pre className="regex-view" dir="auto" data-testid="highlight">
          {segs.map((s, i) =>
            s.match === null ? (
              <Fragment key={i}>{s.text}</Fragment>
            ) : (
              <mark key={i} className={s.match % 2 ? 'alt' : undefined}>
                {s.text}
              </mark>
            ),
          )}
        </pre>
        {shown !== raw.text && <p className="field-hint pad">{formatMessage(ui.tag, t.highlightCut, { count: SHOW_MAX })}</p>}
      </div>
      {r.matches.length > 0 && (
        <div className="panel step table-scroll">
          <table className="data-table start" data-testid="matches">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">{t.match}</th>
                <th scope="col">{t.position}</th>
                {Array.from({ length: groupCount }, (_, g) => (
                  <th scope="col" key={g}>
                    {formatMessage(ui.tag, t.group, { n: groupLabel(g) })}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {r.matches.slice(0, 500).map((m, i) => (
                <tr key={i}>
                  <td>{i + 1}</td>
                  <td>
                    <code dir="ltr">{m.text === '' ? t.emptyMatch : m.text}</code>
                  </td>
                  <td>{formatMessage(ui.tag, t.range, { start: m.index, end: m.end })}</td>
                  {m.groups.map((g, gi) => (
                    <td key={gi}>{g === null ? <span className="field-hint">{t.noGroup}</span> : <code dir="ltr">{g}</code>}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          {r.matches.length > 500 && <p className="field-hint pad">{formatMessage(ui.tag, t.tableCut, { count: 500 })}</p>}
        </div>
      )}
      {r.replaced !== null && (
        <div className="step">
          <OutputText ui={ui} value={r.replaced} label={t.replaced} fileName="replaced.txt" send />
        </div>
      )}
    </>
  );
}
