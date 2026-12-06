import { useCallback, useMemo, useState } from 'react';
import { Check, Select, TextInput } from '../../components/controls';
import { Icon } from '../../components/Icon';
import { OutputText } from '../../components/OutputText';
import { formatMessage } from '../../i18n/format';
import { delimiterKey, delimiters, type CsvWarning, type Delimiter } from '../../lib/csv-options';
import type { ToolIslandProps } from '../../lib/registry';
import { useWorkerTask } from '../../lib/use-worker-task';
import { createClient } from '../../lib/worker-rpc';
import type { ShellStrings } from '../../lib/shell-strings';
import { TextShell } from '../../shells/TextShell';
import type { Messages } from './i18n/en';
import { batchSizes, dialects, type BatchSize, type Dialect, type Options } from './options';
import type { api } from './worker';

const worker = createClient<typeof api>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));

const EXAMPLE = 'id,name,city,zip,active,joined,balance\n1,"O\'Brien, Ana",Madrid,08001,true,2024-01-05,1250.50\n2,राम शर्मा,नई दिल्ली,110001,false,2023-11-20,-40.00\n3,王芳,上海,200000,true,,0\n';

export default function CsvSql({ t, ui }: ToolIslandProps<Messages>) {
  const [o, setO] = useState<Options>({ dialect: 'postgres', table: 'my_table', delimiter: 'auto', header: true, create: true, types: true, emptyNull: true, transaction: false, batch: '100' });
  const set = <K extends keyof Options>(k: K) => (v: Options[K]) => setO((p) => ({ ...p, [k]: v }));

  return (
    <TextShell
      ui={ui}
      inputs={[{ label: t.input, placeholder: t.placeholder, example: EXAMPLE, accept: 'text/csv,.csv,.tsv,.txt', rows: 10 }]}
      options={
        <>
          <div className="pair">
            <Select<Dialect> label={t.dialect} value={o.dialect} onChange={set('dialect')} options={dialects.map((d) => ({ value: d, label: t.dialects[d] }))} />
            <TextInput label={t.table} value={o.table} onChange={set('table')} hint={t.tableHint} dir="auto" />
          </div>
          <div className="pair">
            <Select<Delimiter>
              label={t.delimiter}
              value={o.delimiter}
              onChange={set('delimiter')}
              options={delimiters.map((d) => ({ value: d, label: d === 'auto' ? t.delimiters.auto : t.delimiters[delimiterKey[d]] }))}
            />
            <Select<BatchSize>
              label={t.batch}
              value={o.batch}
              onChange={set('batch')}
              options={batchSizes.map((b) => ({ value: b, label: formatMessage(ui.tag, t.batchRows, { count: Number(b) }) }))}
            />
          </div>
          <div className="checks">
            <Check isSelected={o.header} onChange={set('header')}>
              {t.header}
            </Check>
            <Check isSelected={o.create} onChange={set('create')}>
              {t.create}
            </Check>
            <Check isSelected={o.types} onChange={set('types')}>
              {t.types}
            </Check>
            <Check isSelected={o.emptyNull} onChange={set('emptyNull')}>
              {t.emptyNull}
            </Check>
            <Check isSelected={o.transaction} onChange={set('transaction')}>
              {t.transaction}
            </Check>
          </div>
        </>
      }
    >
      {([input = '']) => <Result input={input} options={o} t={t} ui={ui} />}
    </TextShell>
  );
}

function warningText(ui: ShellStrings, t: Messages, w: CsvWarning) {
  if (w.code === 'fieldCount') return formatMessage(ui.tag, t.warnFields, { row: w.row, expected: w.expected, found: w.found });
  if (w.code === 'quotes') return formatMessage(ui.tag, t.warnQuotes, { row: w.row });
  return t.warnDelimiter;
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
  const d = r.delimiter in delimiterKey ? t.delimiters[delimiterKey[r.delimiter as keyof typeof delimiterKey]] : r.delimiter;
  return (
    <OutputText
      ui={ui}
      value={r.sql}
      label={ui.text.output}
      fileName={`${options.table.trim().replace(/[\\/:*?"<>|]+/g, '_') || 'data'}.sql`}
      type="application/sql"
      send
      head={<span className="status-ok">{formatMessage(ui.tag, t.stats, { rows: r.rows, columns: r.columns.length, delimiter: d })}</span>}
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
