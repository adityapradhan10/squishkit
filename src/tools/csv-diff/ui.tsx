import { useMemo, useState } from 'react';
import { Button } from 'react-aria-components';
import { Select } from '../../components/controls';
import { formatMessage } from '../../i18n/format';
import type { ToolIslandProps } from '../../lib/registry';
import { useWorkerTask, type TaskState } from '../../lib/use-worker-task';
import { createClient } from '../../lib/worker-rpc';
import { TextShell } from '../../shells/TextShell';
import exampleOriginal from './fixtures/original.csv?raw';
import exampleUpdated from './fixtures/updated.csv?raw';
import type { Messages } from './i18n/en';
import { MAX_INPUT_MB } from './limits';
import type { Comparison, Differences, Result } from './logic';
import type { api } from './worker';
import './styles.css';

function csvWorker() {
  return new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
}

const worker = createClient<typeof api>(csvWorker);
type CompareTask = { input: Comparison; stop: AbortController };
const run = ({ input, stop }: CompareTask, signal: AbortSignal) =>
  worker.call('compare', input, { signal: AbortSignal.any([signal, stop.signal]) });
const accept = '.csv,.tsv,.txt,text/csv';
const maxBytes = MAX_INPUT_MB * 1_000_000;

type ViewProps = Pick<ToolIslandProps<Messages>, 't' | 'ui'>;

export default function CsvDiff({ t, ui }: ToolIslandProps<Messages>) {
  return (
    <TextShell
      ui={ui}
      inputs={[
        { label: t.original, placeholder: t.placeholder, example: exampleOriginal, accept, maxBytes, rows: 7 },
        { label: t.updated, placeholder: t.placeholder, example: exampleUpdated, accept, maxBytes, rows: 7 },
      ]}
      outputLabel={t.results}
    >
      {([original = '', updated = '']) => <Compare original={original} updated={updated} t={t} ui={ui} />}
    </TextShell>
  );
}

function Compare({ original, updated, t, ui }: ViewProps & Omit<Comparison, 'key'>) {
  const [key, setKey] = useState('');
  const [paused, setPaused] = useState<Comparison | null>(null);
  // One controller for every call started since the last Cancel, so Cancel also stops a superseded
  // call still queued in the worker client (which would otherwise be sent again to a fresh worker).
  // A new controller also starts a new task, which is how "Start again" retries a failed comparison.
  const [stop, setStop] = useState(() => new AbortController());
  const input = useMemo(() => (original && updated ? { original, updated, key } : null), [original, updated, key]);
  const stopped = input === paused;
  const active = useMemo(() => (input && !stopped ? { input, stop } : null), [input, stopped, stop]);
  const task = useWorkerTask(run, active, 15_000);
  const keys = useLastKeys(task);
  if (!input) return <p className="panel empty">{t.enterBoth}</p>;
  return (
    <div className="form csv-diff">
      <KeySelector keys={keys} chosen={key} onChoose={setKey} t={t} />
      <ComparisonStatus task={task} t={t} ui={ui} />
      <WorkerStatus
        status={stopped ? 'paused' : task.status}
        cancel={() => {
          stop.abort();
          setStop(new AbortController());
          setPaused(input);
        }}
        resume={() => setPaused(null)}
        restart={() => setStop(new AbortController())}
        t={t}
        ui={ui}
      />
    </div>
  );
}

/** The last columns found, kept so a key can still be chosen after a failed or timed-out comparison. */
function useLastKeys(task: TaskState<Result>): readonly string[] {
  const [keys, setKeys] = useState<readonly string[]>([]);
  const latest = lastResult(task)?.keys;
  if (latest && latest !== keys) setKeys(latest);
  return latest ?? keys;
}

function lastResult(task: TaskState<Result>) {
  if (task.status === 'done') return task.result;
  if (task.status === 'pending') return task.last;
  return null;
}

function KeySelector({
  keys,
  chosen,
  onChoose,
  t,
}: {
  keys: readonly string[];
  chosen: string;
  onChoose: (key: string) => void;
  t: Messages;
}) {
  if (!keys.length) return null;
  return (
    <Select
      label={t.keyColumn}
      hint={t.keyHint}
      value={keys.includes(chosen) ? chosen : ''}
      onChange={onChoose}
      options={[{ value: '', label: t.selectKey }, ...keys.map((name) => ({ value: name, label: name }))]}
    />
  );
}

function WorkerStatus({
  status,
  cancel,
  resume,
  restart,
  t,
  ui,
}: ViewProps & {
  status: TaskState<Result>['status'] | 'paused';
  cancel: () => void;
  resume: () => void;
  restart: () => void;
}) {
  if (status === 'paused') return <TaskNotice message={t.cancelled} action={t.retry} onAction={resume} />;
  if (status === 'pending') return <TaskNotice message={ui.file.working} action={ui.common.cancel} onAction={cancel} />;
  if (status === 'error' || status === 'timedOut') {
    return (
      <div className="panel-head panel">
        <span className="err-msg" role="alert">
          {t.failed}
        </span>
        <Button className="btn btn-sm" onPress={restart}>
          {ui.common.restart}
        </Button>
      </div>
    );
  }
  return null;
}

function TaskNotice({ message, action, onAction }: { message: string; action: string; onAction: () => void }) {
  return (
    <div className="panel-head panel">
      <span role="status">{message}</span>
      <Button className="btn btn-sm" onPress={onAction}>
        {action}
      </Button>
    </div>
  );
}

function ComparisonStatus({ task, t, ui }: ViewProps & { task: TaskState<Result> }) {
  if (task.status !== 'done') return null;
  const { result } = task;
  if (result.kind === 'problem') return <ValidationMessage result={result} t={t} ui={ui} />;
  if (result.kind === 'diff') return <DiffReport diff={result.diff} t={t} ui={ui} />;
  return result.keys.length ? null : <ComparisonAlert message={t.noCommon} />;
}

function ValidationMessage({ result, t, ui }: ViewProps & { result: Extract<Result, { kind: 'problem' }> }) {
  const { issue } = result;
  const message = formatMessage(ui.tag, t.errors[issue.code], {
    file: t[result.side],
    limit: MAX_INPUT_MB,
    ...('row' in issue && { row: issue.row }),
    ...('column' in issue && { column: issue.column }),
  });
  return <ComparisonAlert message={message} />;
}

function ComparisonAlert({ message }: { message: string }) {
  return (
    <p className="panel pad err-msg" role="alert">
      {message}
    </p>
  );
}

function DiffReport({ diff, t, ui }: ViewProps & { diff: Differences }) {
  const stats = [
    [t.added, diff.added.total],
    [t.removed, diff.removed.total],
    [t.changed, diff.changed.total],
    [t.unchanged, diff.unchanged],
  ] as const;
  return (
    <div className="panel pad form">
      <p role="status">{stats.map(([label, count]) => formatMessage(ui.tag, t.stat, { label, count })).join(' · ')}</p>
      <KeyList label={t.added} data={diff.added} t={t} ui={ui} />
      <KeyList label={t.removed} data={diff.removed} t={t} ui={ui} />
      <ChangeList change={diff.changed} t={t} ui={ui} />
      <KeyList label={t.columnsAdded} data={diff.columnsAdded} t={t} ui={ui} />
      <KeyList label={t.columnsRemoved} data={diff.columnsRemoved} t={t} ui={ui} />
    </div>
  );
}

function KeyList({ label, data, t, ui }: ViewProps & { label: string; data: Differences['added'] }) {
  if (data.total === 0) return null;
  return (
    <div>
      <h3 className="ws-h">{label}</h3>
      <ul className="csv-diff-list">
        {data.keys.map((value, index) => (
          <li key={index}>
            <bdi>{value}</bdi>
          </li>
        ))}
      </ul>
      <Omitted count={data.total - data.keys.length} t={t} ui={ui} />
    </div>
  );
}

function ChangeList({ change, t, ui }: ViewProps & { change: Differences['changed'] }) {
  if (change.total === 0) return null;
  return (
    <div>
      <h3 className="ws-h">{t.changed}</h3>
      <ul className="csv-diff-list">
        {change.rows.map((row, index) => (
          <li key={index}>
            <strong>
              <bdi>{row.key}</bdi>
            </strong>
            <dl className="csv-diff-values">
              {row.cells.map((cell, index) => (
                <div key={index}>
                  <dt>
                    <bdi>{cell.column}</bdi>
                  </dt>
                  <dd>
                    {t.before} <bdi>{cell.before || t.blank}</bdi>
                  </dd>
                  <dd>
                    {t.after} <bdi>{cell.after || t.blank}</bdi>
                  </dd>
                </div>
              ))}
            </dl>
            <Omitted count={row.total - row.cells.length} t={t} ui={ui} />
          </li>
        ))}
      </ul>
      <Omitted count={change.total - change.rows.length} t={t} ui={ui} />
    </div>
  );
}

function Omitted({ count, t, ui }: ViewProps & { count: number }) {
  return count > 0 && <p className="field-hint">{formatMessage(ui.tag, t.omitted, { count })}</p>;
}
