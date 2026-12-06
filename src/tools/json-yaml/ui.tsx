import { useCallback, useMemo, useState } from 'react';
import { Choices } from '../../components/controls';
import { OutputText } from '../../components/OutputText';
import { SendTo } from '../../components/SendTo';
import { formatMessage } from '../../i18n/format';
import { useWorkerTask } from '../../lib/use-worker-task';
import { createClient } from '../../lib/worker-rpc';
import type { SendTarget, ToolIslandProps } from '../../lib/registry';
import type { ShellStrings } from '../../lib/shell-strings';
import { TextShell } from '../../shells/TextShell';
import type { Messages } from './i18n/en';
import type { Direction, Indent } from './logic';
import type { api } from './worker';

const worker = createClient<typeof api>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));

const EXAMPLE = '{"service":"api","replicas":3,"enabled":true,"ports":[80,443],"env":{"REGION":"ap-south-1","DEBUG":"false"},"owners":["ops@example.com"]}';

export default function JsonYaml({ t, ui, targets }: ToolIslandProps<Messages>) {
  const [direction, setDirection] = useState<Direction>('auto');
  const [indent, setIndent] = useState<Indent>(2);

  return (
    <TextShell
      ui={ui}
      inputs={[{ label: t.input, placeholder: t.placeholder, example: EXAMPLE, accept: 'application/json,.json,.yaml,.yml,.txt', rows: 12 }]}
      options={
        <>
          <Choices
            label={t.direction}
            value={direction}
            onChange={setDirection}
            options={[
              { value: 'auto', label: t.auto },
              { value: 'toYaml', label: t.toYaml },
              { value: 'toJson', label: t.toJson },
            ]}
          />
          <Choices
            label={t.indent}
            value={String(indent) as '2' | '4'}
            onChange={(v) => setIndent(Number(v) as Indent)}
            options={[
              { value: '2', label: t.spaces2 },
              { value: '4', label: t.spaces4 },
            ]}
          />
        </>
      }
    >
      {([input = '']) => <Result input={input} direction={direction} indent={indent} t={t} ui={ui} targets={targets} />}
    </TextShell>
  );
}

function Result(props: { input: string; direction: Direction; indent: Indent; t: Messages; ui: ShellStrings; targets: readonly SendTarget[] }) {
  const { input, direction, indent, t, ui, targets } = props;
  const args = useMemo(() => (input.trim() ? { input, direction, indent } : null), [input, direction, indent]);
  const run = useCallback((a: { input: string; direction: Direction; indent: Indent }, signal: AbortSignal) => worker.call('run', a, { signal }), []);
  const task = useWorkerTask(run, args, 10_000);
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
          {formatMessage(ui.tag, ui.text.errorAt, { line: r.error.line, column: r.error.column, message: t.errors[r.error.code] })}
        </p>
        {direction === 'auto' && r.from === 'json' && <p className="field-hint pad">{t.autoHint}</p>}
      </div>
    );
  const toJson = r.from === 'yaml';
  return (
    <>
      <OutputText
        ui={ui}
        value={r.output}
        label={ui.text.output}
        fileName={toJson ? 'data.json' : 'data.yaml'}
        type={toJson ? 'application/json' : 'application/yaml'}
        head={<span className="status-ok">{toJson ? t.convertedToJson : t.convertedToYaml}</span>}
        foot={
          (r.documents > 1 || r.nonFinite) && (
            <>
              {r.documents > 1 && <p className="field-hint">{formatMessage(ui.tag, t.manyDocs, { count: r.documents })}</p>}
              {r.nonFinite && <p className="field-hint">{t.nonFinite}</p>}
            </>
          )
        }
      />
      {toJson && (
        <div className="step notes">
          <SendTo label={ui.sendTo} targets={targets} kind="json" items={() => [{ kind: 'text', text: r.output }]} />
        </div>
      )}
    </>
  );
}
