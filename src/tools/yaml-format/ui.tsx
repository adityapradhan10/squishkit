import { useCallback, useMemo, useState } from 'react';
import { Check, Choices, Select } from '../../components/controls';
import { Icon } from '../../components/Icon';
import { OutputText } from '../../components/OutputText';
import { formatMessage } from '../../i18n/format';
import type { ToolIslandProps } from '../../lib/registry';
import { useWorkerTask } from '../../lib/use-worker-task';
import { createClient } from '../../lib/worker-rpc';
import type { ShellStrings } from '../../lib/shell-strings';
import { TextShell } from '../../shells/TextShell';
import type { Messages } from './i18n/en';
import type { Indent, LineWidth, Options, Warning } from './options';
import type { api } from './worker';

const worker = createClient<typeof api>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));

const EXAMPLE = `# Service settings
service:   api
replicas: 3
ports: [80, 443]
country: no   # a YAML 1.1 reader sees false here
defaults: &defaults
    timeout: 30
    region: "ap-south-1"
production:
    <<: *defaults
    name: "उत्पादन"
---
service: worker
`;

export default function YamlFormat({ t, ui }: ToolIslandProps<Messages>) {
  const [o, setO] = useState<Options>({ indent: 2, indentSeq: true, sortKeys: false, block: false, unquote: false, lineWidth: '0' });
  const set = <K extends keyof Options>(k: K) => (v: Options[K]) => setO((p) => ({ ...p, [k]: v }));
  return (
    <TextShell
      ui={ui}
      inputs={[{ label: t.input, placeholder: t.placeholder, example: EXAMPLE, accept: 'application/yaml,.yaml,.yml,.txt', rows: 12 }]}
      options={
        <>
          <div className="pair">
            <Choices
              label={t.indent}
              value={String(o.indent) as '2' | '4'}
              onChange={(v) => set('indent')(Number(v) as Indent)}
              options={[
                { value: '2', label: t.spaces2 },
                { value: '4', label: t.spaces4 },
              ]}
            />
            <Select<LineWidth>
              label={t.lineWidth}
              value={o.lineWidth}
              onChange={set('lineWidth')}
              options={[
                { value: '0', label: t.never },
                { value: '80', label: formatMessage(ui.tag, t.chars, { count: 80 }) },
                { value: '120', label: formatMessage(ui.tag, t.chars, { count: 120 }) },
              ]}
            />
          </div>
          <div className="checks">
            <Check isSelected={o.indentSeq} onChange={set('indentSeq')}>
              {t.indentSeq}
            </Check>
            <Check isSelected={o.sortKeys} onChange={set('sortKeys')}>
              {t.sortKeys}
            </Check>
            <Check isSelected={o.block} onChange={set('block')}>
              {t.block}
            </Check>
            <Check isSelected={o.unquote} onChange={set('unquote')}>
              {t.unquote}
            </Check>
          </div>
        </>
      }
    >
      {([input = '']) => <Result input={input} options={o} t={t} ui={ui} />}
    </TextShell>
  );
}

function warningText(ui: ShellStrings, t: Messages, w: Warning) {
  return w.code === 'yaml11' ? formatMessage(ui.tag, t.warnYaml11, { line: w.line, value: w.value }) : t.warnComments;
}

function Result(props: { input: string; options: Options; t: Messages; ui: ShellStrings }) {
  const { input, options, t, ui } = props;
  const args = useMemo(() => (input.trim() ? { input, options } : null), [input, options]);
  const run = useCallback((a: { input: string; options: Options }, signal: AbortSignal) => worker.call('run', a, { signal }), []);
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
  if (r.ok === 'empty') return <div className="panel empty">{t.empty}</div>;
  if (r.ok === false)
    return (
      <div className="panel">
        <p className="status status-err warn" role="alert">
          {formatMessage(ui.tag, ui.text.errorAt, { line: r.line, column: r.column, message: t.errors[r.code] })}
        </p>
        {r.count > 1 && <p className="field-hint pad">{formatMessage(ui.tag, t.moreErrors, { count: r.count - 1 })}</p>}
      </div>
    );
  return (
    <OutputText
      ui={ui}
      value={r.output}
      label={ui.text.output}
      fileName="formatted.yaml"
      send
      type="application/yaml"
      head={
        <span className="status-ok">
          {formatMessage(ui.tag, t.valid, { count: r.documents })}
          {r.unchanged && ` · ${t.unchanged}`}
        </span>
      }
      foot={
        r.warnings.length > 0 && (
          <ul className="warn-list">
            {r.warnings.map((w, i) => (
              <li key={i}>
                <Icon name="alert" />
                <span>{warningText(ui, t, w)}</span>
              </li>
            ))}
          </ul>
        )
      }
    />
  );
}
