import { useCallback, useMemo, useState } from 'react';
import { Check, Choices, Select } from '../../components/controls';
import { Icon } from '../../components/Icon';
import { OutputText } from '../../components/OutputText';
import { SendTo } from '../../components/SendTo';
import { formatMessage } from '../../i18n/format';
import { useWorkerTask } from '../../lib/use-worker-task';
import { createClient } from '../../lib/worker-rpc';
import type { SendTarget, ToolIslandProps } from '../../lib/registry';
import type { ShellStrings } from '../../lib/shell-strings';
import { TextShell } from '../../shells/TextShell';
import type { Messages } from './i18n/en';
import { delimiterKey, delimiters, type Delimiter } from '../../lib/csv-options';
import type { Options, Warning } from './options';
import type { api } from './worker';

const worker = createClient<typeof api>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));

const EXAMPLE = 'id,name,city,zip,active,address.street,tags.0,tags.1\n1,"Lee, Ana",Madrid,08001,true,Calle Mayor 5,new,vip\n2,राम शर्मा,नई दिल्ली,110001,false,,,\n3,王芳,上海,200000,true,南京路 1 号,vip,\n';

export default function CsvJson({ t, ui, targets }: ToolIslandProps<Messages>) {
  const [o, setO] = useState<Options>({ direction: 'auto', delimiter: 'auto', header: true, types: true, nested: false, safe: true });
  const set = <K extends keyof Options>(k: K) => (v: Options[K]) => setO((p) => ({ ...p, [k]: v }));
  const toJson = o.direction !== 'toCsv';
  const toCsv = o.direction !== 'toJson';

  return (
    <TextShell
      ui={ui}
      inputs={[{ label: t.input, placeholder: t.placeholder, example: EXAMPLE, accept: 'text/csv,application/json,.csv,.tsv,.json,.txt', rows: 12 }]}
      options={
        <>
          <Choices
            label={t.direction}
            value={o.direction}
            onChange={set('direction')}
            options={[
              { value: 'auto', label: t.auto },
              { value: 'toJson', label: t.toJson },
              { value: 'toCsv', label: t.toCsv },
            ]}
          />
          <Select<Delimiter>
            label={t.delimiter}
            value={o.delimiter}
            onChange={set('delimiter')}
            options={delimiters.map((d) => ({ value: d, label: d === 'auto' ? t.delimiters.auto : t.delimiters[delimiterKey[d]] }))}
          />
          <div className="checks">
            {toJson && (
              <>
                <Check isSelected={o.header} onChange={set('header')}>
                  {t.header}
                </Check>
                <Check isSelected={o.types} onChange={set('types')}>
                  {t.types}
                </Check>
                <Check isSelected={o.nested} onChange={set('nested')} isDisabled={!o.header}>
                  {t.nested}
                </Check>
              </>
            )}
            {toCsv && (
              <Check isSelected={o.safe} onChange={set('safe')}>
                {t.safe}
              </Check>
            )}
          </div>
        </>
      }
    >
      {([input = '']) => <Result input={input} options={o} t={t} ui={ui} targets={targets} />}
    </TextShell>
  );
}

function warningText(ui: ShellStrings, t: Messages, w: Warning) {
  if (w.code === 'fieldCount') return formatMessage(ui.tag, t.warnFields, { row: w.row, expected: w.expected, found: w.found });
  if (w.code === 'quotes') return formatMessage(ui.tag, t.warnQuotes, { row: w.row });
  return t.warnDelimiter;
}

function Result(props: { input: string; options: Options; t: Messages; ui: ShellStrings; targets: readonly SendTarget[] }) {
  const { input, options, t, ui, targets } = props;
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
          {formatMessage(ui.tag, ui.text.errorAt, { line: r.line, column: r.column, message: t.badJson })}
        </p>
      </div>
    );
  const json = r.from === 'csv';
  const d = r.delimiter in delimiterKey ? t.delimiters[delimiterKey[r.delimiter as keyof typeof delimiterKey]] : r.delimiter;
  const stats = formatMessage(ui.tag, json ? t.statsJson : t.statsCsv, { rows: r.rows, columns: r.columns, delimiter: d });
  return (
    <>
      <OutputText
        ui={ui}
        value={r.output}
        label={ui.text.output}
        fileName={json ? 'data.json' : 'data.csv'}
        type={json ? 'application/json' : 'text/csv'}
        head={<span className="status-ok">{stats}</span>}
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
      {json && (
        <div className="step notes">
          <SendTo label={ui.sendTo} targets={targets} kind="json" items={() => [{ kind: 'text', text: r.output }]} />
        </div>
      )}
    </>
  );
}
