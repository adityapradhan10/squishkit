import { useEffect, useMemo, useRef, useState } from 'react';
import { Button } from 'react-aria-components';
import { Check, Choices, TextInput } from '../../components/controls';
import { CopyList } from '../../components/CopyList';
import { Icon } from '../../components/Icon';
import { SendTo, useSendTargets } from '../../components/SendTo';
import { formatMessage } from '../../i18n/format';
import { formatBytes, formatList } from '../../lib/format';
import type { ToolIslandProps } from '../../lib/registry';
import { readJson, writeJson } from '../../lib/storage';
import { createClient } from '../../lib/worker-rpc';
import { TextShell } from '../../shells/TextShell';
import type { ShellStrings } from '../../lib/shell-strings';
import type { Messages } from './i18n/en';
import { algoIds, algorithms, algosOfLength, checksums, defaultAlgos, matches, parseExpected, toBase64, toHex, weak, type Algo, type Digests } from './logic';
import type { api } from './worker';
import './styles.css';

const worker = createClient<typeof api>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
const KEY = 'hash-generate:algos';
type Format = 'hex' | 'upper' | 'base64';
type Args = { algos: Algo[]; text?: string; file?: File; run: number };

interface HashState {
  args: Args | null;
  progress: number;
  result: Digests | null;
  error: string | null;
  cancelled: boolean;
}
const fresh = (args: Args | null): HashState => ({ args, progress: 0, result: null, error: null, cancelled: false });

/** Runs the hash for `args`. Text runs are cheap, so a newer one just wins; a file run can be cancelled. */
function useHash(args: Args | null) {
  const [state, setState] = useState<HashState>(fresh(null));
  const ctrl = useRef<AbortController | null>(null);
  useEffect(() => {
    if (!args) return;
    const c = new AbortController();
    ctrl.current = c;
    let stale = false;
    const call = { algos: args.algos, ...(args.file ? { file: args.file } : { text: args.text ?? '' }) };
    worker
      .call('hash', call, { signal: c.signal, onProgress: (p) => !stale && setState({ ...fresh(args), progress: p }) })
      .then(
        (result) => !stale && setState({ ...fresh(args), progress: 1, result }),
        (e: unknown) => !stale && setState({ ...fresh(args), cancelled: c.signal.aborted, error: c.signal.aborted ? null : String(e) }),
      );
    return () => {
      stale = true;
      if (args.file) c.abort();
    };
  }, [args]);
  return { ...(state.args === args ? state : fresh(args)), last: state.result, cancel: () => ctrl.current?.abort() };
}

export default function HashGenerate({ t, ui }: ToolIslandProps<Messages>) {
  const [algos, setAlgos] = useState<readonly Algo[]>(defaultAlgos);
  const [format, setFormat] = useState<Format>('hex');
  const [expected, setExpected] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [run, setRun] = useState(0);

  useEffect(() => {
    const saved = readJson<unknown>(KEY, null);
    if (Array.isArray(saved)) {
      const ok = saved.filter((a): a is Algo => algoIds.includes(a as Algo));
      if (ok.length) queueMicrotask(() => setAlgos(ok));
    }
  }, []);
  const toggle = (a: Algo, on: boolean) => {
    const next = algoIds.filter((x) => (x === a ? on : algos.includes(x)));
    setAlgos(next);
    writeJson(KEY, next);
  };

  return (
    <TextShell
      ui={ui}
      inputs={[{ label: t.input, placeholder: t.placeholder, rows: 6 }]}
      onFile={(f) => {
        setFile(f);
        return true;
      }}
      outputLabel={t.results}
      options={
        <>
          <fieldset className="checks cols">
            <legend className="field-label">{t.algorithms}</legend>
            {algoIds.map((a) => (
              <Check key={a} isSelected={algos.includes(a)} onChange={(on) => toggle(a, on)}>
                {algorithms[a].name}
              </Check>
            ))}
          </fieldset>
          <Choices
            label={t.format}
            value={format}
            onChange={setFormat}
            options={[
              { value: 'hex', label: t.formats.hex },
              { value: 'upper', label: t.formats.upper },
              { value: 'base64', label: t.formats.base64 },
            ]}
          />
          <TextInput label={t.compare} hint={t.compareHint} value={expected} onChange={setExpected} dir="ltr" />
          {!file && <p className="field-hint">{t.fileHint}</p>}
        </>
      }
    >
      {([text = '']) => (
        <Result
          t={t}
          ui={ui}
          algos={algos}
          text={text}
          file={file}
          run={run}
          format={format}
          expected={expected}
          onRemove={() => setFile(null)}
          onAgain={() => setRun((r) => r + 1)}
        />
      )}
    </TextShell>
  );
}

function Result(props: { t: Messages; ui: ShellStrings; algos: readonly Algo[]; text: string; file: File | null; run: number; format: Format; expected: string; onRemove: () => void; onAgain: () => void }) {
  const targets = useSendTargets();
  const { t, ui, algos, text, file, format } = props;
  const algoKey = algos.join();
  const args = useMemo<Args | null>(() => {
    const list = algoKey ? (algoKey.split(',') as Algo[]) : [];
    if (!list.length) return null;
    if (file) return { algos: list, file, run: props.run };
    return text ? { algos: list, text, run: props.run } : null;
  }, [algoKey, file, text, props.run]);
  const h = useHash(args);

  const chip = file && (
    <span className="file-chip" data-testid="file">
      <b>{file.name}</b> · {formatBytes(file.size, ui.tag)}
      <Button className="btn btn-sm btn-ghost" onPress={props.onRemove}>
        <Icon name="x" />
        <span>{t.removeFile}</span>
      </Button>
    </span>
  );

  if (!algos.length) return <div className="panel empty">{t.pickOne}</div>;
  if (!file && !text) return <div className="panel empty">{t.empty}</div>;

  const digests = h.result ?? (file ? null : h.last);
  if (!digests) {
    return (
      <div className="panel">
        <div className="panel-head">{chip}</div>
        {h.error ? (
          <p className="err-msg pad" role="alert">
            {formatMessage(ui.tag, ui.file.errRead, { name: file?.name ?? '' })}
          </p>
        ) : h.cancelled ? (
          <p className="field-hint pad">
            {t.cancelled}{' '}
            <Button className="btn btn-sm" onPress={props.onAgain}>
              {t.again}
            </Button>
          </p>
        ) : (
          <p className="field-hint pad hash-progress">
            <progress max={1} value={h.progress || undefined} aria-label={t.hashing} />
            <span>{formatMessage(ui.tag, t.hashingProgress, { percent: Math.floor(h.progress * 100) })}</span>
            {file && (
              <Button className="btn btn-sm" onPress={h.cancel}>
                {ui.common.cancel}
              </Button>
            )}
          </p>
        )}
      </div>
    );
  }

  const show = (b: Uint8Array) => (format === 'base64' ? toBase64(b) : toHex(b, format === 'upper'));
  const want = props.expected.trim() ? parseExpected(props.expected) : null;
  const hit = want ? matches(digests, want) : [];
  const names = (ids: readonly Algo[]) => formatList(ids.map((a) => algorithms[a].name), ui.tag);
  const shown = algos.filter((a) => digests[a]);

  return (
    <>
      <div className="panel">
        {chip && <div className="panel-head">{chip}</div>}
        <CopyList
          ui={ui}
          label={t.results}
          rows={shown.map((a) => ({ key: a, label: algorithms[a].name, value: show(digests[a]!), code: true, marked: hit.includes(a) }))}
        />
      </div>
      {props.expected.trim() && (
        <p className={hit.length ? 'ok-msg step' : 'err-msg step'} role="status" data-testid="compare">
          {!want
            ? t.notAHash
            : hit.length
              ? formatMessage(ui.tag, t.match, { algos: names(hit) })
              : algosOfLength(want.length).length
                ? formatMessage(ui.tag, t.noMatchLike, { algos: names(algosOfLength(want.length)) })
                : t.noMatch}
        </p>
      )}
      {shown.some((a) => weak.has(a) || checksums.has(a)) && <p className="field-hint step">{t.weakNote}</p>}
      <div className="step notes">
        <SendTo
          label={ui.sendTo}
          targets={targets}
          kind="text"
          items={() => [{ kind: 'text', text: shown.map((a) => `${algorithms[a].name}: ${show(digests[a]!)}`).join('\n') }]}
        />
      </div>
    </>
  );
}
