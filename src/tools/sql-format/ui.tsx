import { useCallback, useMemo, useState } from 'react';
import { Choices, Select } from '../../components/controls';
import { OutputText } from '../../components/OutputText';
import { formatMessage } from '../../i18n/format';
import type { ToolIslandProps } from '../../lib/registry';
import { useWorkerTask } from '../../lib/use-worker-task';
import { createClient } from '../../lib/worker-rpc';
import { TextShell } from '../../shells/TextShell';
import type { ShellStrings } from '../../lib/shell-strings';
import type { Messages } from './i18n/en';
import { dialects, type Dialect, type Indent, type KeywordCase, type SqlOptions } from './logic';
import type { api } from './worker';

const worker = createClient<typeof api>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
const EXAMPLE =
  "select o.id, c.name, sum(i.qty*i.price) as total from orders o join customers c on c.id=o.customer_id left join items i on i.order_id=o.id where o.created_at >= '2024-01-01' and c.country in ('IN','ES') group by o.id, c.name having sum(i.qty*i.price) > 100 order by total desc limit 20;";

export default function SqlFormat({ t, ui }: ToolIslandProps<Messages>) {
  const [dialect, setDialect] = useState<Dialect>('sql');
  const [keywordCase, setKeywordCase] = useState<KeywordCase>('upper');
  const [indent, setIndent] = useState<Indent>('2');
  const options = useMemo(() => ({ dialect, keywordCase, indent }), [dialect, keywordCase, indent]);

  return (
    <TextShell
      ui={ui}
      inputs={[{ label: t.input, placeholder: t.placeholder, example: EXAMPLE, accept: '.sql,.txt,text/plain', rows: 10 }]}
      options={
        <>
          <Select label={t.dialect} value={dialect} onChange={setDialect} options={(Object.keys(dialects) as Dialect[]).map((d) => ({ value: d, label: dialects[d] }))} />
          <Choices
            label={t.keywordCase}
            value={keywordCase}
            onChange={setKeywordCase}
            options={[
              { value: 'upper', label: t.upper },
              { value: 'lower', label: t.lower },
              { value: 'preserve', label: t.preserve },
            ]}
          />
          <Choices
            label={t.indent}
            value={indent}
            onChange={setIndent}
            options={[
              { value: '2', label: t.spaces2 },
              { value: '4', label: t.spaces4 },
              { value: 'tab', label: t.tabs },
            ]}
          />
        </>
      }
    >
      {([input = '']) => <Result input={input} options={options} t={t} ui={ui} />}
    </TextShell>
  );
}

function Result({ input, options, t, ui }: { input: string; options: SqlOptions; t: Messages; ui: ShellStrings }) {
  const args = useMemo(() => (input.trim() ? { input, options } : null), [input, options]);
  const run = useCallback((a: { input: string; options: SqlOptions }, signal: AbortSignal) => worker.call('run', a, { signal }), []);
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
  if (!r.ok)
    return (
      <div className="panel">
        <p className="status status-err warn" role="alert">
          {formatMessage(ui.tag, ui.text.errorAt, { line: r.line, column: r.column, message: formatMessage(ui.tag, t.cantRead, { dialect: dialects[options.dialect] }) })}
        </p>
        {r.near && (
          <p className="field-hint pad">
            {t.near} <code dir="ltr">{r.near}</code>
          </p>
        )}
      </div>
    );
  return <OutputText ui={ui} value={r.output} label={ui.text.output} fileName="query.sql" type="application/sql" send />;
}
