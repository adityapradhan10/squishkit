/**
 * File shell: add (drop / pick / paste / handoff) → options → run in a worker with progress and
 * cancel → results with download, download-all (ZIP) and send-to.
 *
 * Laid out as a workspace: the main column shows the work (the tool's `stage`, such as a crop box,
 * or the preview of the selected file and its result); the panel beside it lists the files, holds
 * the settings and the action button.
 *
 * mode 'each': every file is processed on its own (compress, convert…). With `auto`, that happens
 *              as soon as files are added and again whenever `runKey` (the options) changes; that
 *              suits quick, light work. Otherwise nothing runs until the user presses the action
 *              button, and changed options mark the results as out of date.
 * mode 'all':  all files together, in the listed order, when the user presses the action (merge…).
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Button, FileTrigger } from 'react-aria-components';
import { BlobImage } from '../components/BlobImage';
import { Icon } from '../components/Icon';
import { SendTo } from '../components/SendTo';
import { PanelSection, Workspace } from '../components/Workspace';
import { formatMessage } from '../i18n/format';
import { saveBlob } from '../lib/download';
import { formatBytes, formatList, formatNumber, formatPercent } from '../lib/format';
import type { SendTarget } from '../lib/registry';
import { sniffFile } from '../lib/sniff';
import { overPixelLimit } from '../lib/image/dimensions';
import type { FileKind, Kind } from '../lib/tool';
import type { ShellStrings } from '../lib/shell-strings';
import { fileProblem, hasWork } from './file-check';
import { useToolInput } from './useToolInput';

export interface InputFile {
  readonly id: string;
  readonly file: File;
  readonly kind: FileKind;
}
export interface OutputFile {
  readonly name: string;
  readonly blob: Blob;
  /** Usually a file type; a report (e.g. JSON) can use a text kind. */
  readonly kind: Kind;
  /** Short note shown next to the result (e.g. "already optimal"). */
  readonly note?: string;
}
export interface RunCtx {
  readonly signal: AbortSignal;
  progress(fraction: number): void;
}

/** idle: added, not asked to run yet (manual tools); waiting: queued. */
type Status = 'idle' | 'waiting' | 'working' | 'done' | 'failed';
interface Item extends InputFile {
  status: Status;
  progress: number;
  outputs: OutputFile[];
  error: string | null;
}

export interface FileShellProps {
  ui: ShellStrings;
  accept: readonly FileKind[];
  /** Labels for the accepted kinds, e.g. ["JPEG", "PNG"]. */
  acceptLabels: readonly string[];
  maxFileBytes: number;
  multiple?: boolean;
  mode: 'each' | 'all';
  /** 'each' mode only: run as soon as files are added or options change (for quick, light work). */
  auto?: boolean;
  /** Heading of the add step, e.g. "Add images". */
  addLabel: string;
  dropLabel?: string;
  /** The action button, e.g. "Compress". */
  runLabel?: string;
  /** Settings, shown in the panel. */
  options?: (files: readonly InputFile[]) => ReactNode;
  /** The tool's own work area in the main column (a crop box, page thumbnails…). */
  stage?: (files: readonly InputFile[]) => ReactNode;
  /** Changing it re-runs every file ('each' + auto) or marks the results out of date. */
  runKey?: string;
  /** False while the current files or settings can't be run (the tool says why); the action button is then off. */
  canStart?: (files: readonly InputFile[]) => boolean;
  runEach?: (input: InputFile, ctx: RunCtx) => Promise<OutputFile[]>;
  runAll?: (inputs: readonly InputFile[], ctx: RunCtx) => Promise<OutputFile[]>;
  /** Turns a thrown error into a user-facing message. */
  errorMessage?: (err: unknown, input?: InputFile) => string | null;
  preview?: (input: InputFile, output: OutputFile) => ReactNode;
  /** Show size change (compress-type tools). */
  showSavings?: boolean;
  zipName: string;
  targets: readonly SendTarget[];
  /** Extra content under the work area (tool notes). */
  footer?: ReactNode;
}

let nextId = 0;
const newId = () => `f${++nextId}`;

export function FileShell(props: FileShellProps) {
  const { ui, mode } = props;
  const manual = mode === 'all' || props.auto !== true;
  const [items, setItems] = useState<Item[]>([]);
  const [rejected, setRejected] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [allState, setAllState] = useState<{ status: Status; progress: number; outputs: OutputFile[]; error: string | null }>({
    status: 'waiting',
    progress: 0,
    outputs: [],
    error: null,
  });
  // Options changed since the last run (manual tools): the results no longer match the settings.
  const [stale, setStale] = useState(false);
  // With a stage, the main column shows the stage ("edit") or the selected result ("result").
  const [view, setView] = useState<'edit' | 'result'>('edit');
  const [zipping, setZipping] = useState(false);
  const abort = useRef<AbortController | null>(null);
  const pickRef = useRef<HTMLButtonElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const live = useRef(props);
  useLayoutEffect(() => {
    live.current = props;
  });

  const message = useCallback(
    (err: unknown, input?: InputFile) => {
      if (err instanceof DOMException && err.name === 'AbortError') return null;
      const custom = live.current.errorMessage?.(err, input);
      if (custom) return custom;
      if (err instanceof RangeError || (err instanceof Error && /memory/i.test(err.message))) return ui.file.errMemory;
      return formatMessage(ui.tag, ui.file.errRead, { name: input?.file.name ?? '' });
    },
    [ui],
  );

  const addFiles = useCallback(
    async (files: File[]) => {
      const p = live.current;
      const list = p.multiple === false ? files.slice(0, 1) : files;
      const added: Item[] = [];
      const bad: string[] = [];
      const first: Status = p.mode === 'each' && p.auto === true ? 'waiting' : 'idle';
      for (const file of list) {
        const kind = await sniffFile(file);
        const problem = fileProblem(file.size, kind, p);
        if (problem) {
          bad.push(formatMessage(ui.tag, ui.file[problem], { name: file.name, size: formatBytes(p.maxFileBytes, ui.tag) }));
          continue;
        }
        added.push({ id: newId(), file, kind: kind!, status: first, progress: 0, outputs: [], error: null });
      }
      setRejected(bad);
      if (added.length) {
        setItems((prev) => (p.multiple === false ? added : [...prev, ...added]));
        setAllState((s) => ({ ...s, status: 'waiting', outputs: [], error: null }));
        setView('edit');
      }
    },
    [ui],
  );

  useToolInput({ onFiles: (files) => void addFiles(files) });

  // Options changed: auto tools run everything again; manual tools mark their results out of date.
  const runKey = props.runKey ?? '';
  const [appliedKey, setAppliedKey] = useState(runKey);
  if (runKey !== appliedKey) {
    setAppliedKey(runKey);
    setView('edit');
    if (!manual) setItems((prev) => prev.map((i) => ({ ...i, status: 'waiting', progress: 0, error: null })));
    else if (items.some((i) => i.status !== 'idle') || allState.status === 'done' || allState.status === 'working') setStale(true);
  }

  // A new runKey cancels an automatic run in progress (cleanups run before the queue effect below starts the next).
  useEffect(
    () => () => {
      if (!manual) abort.current?.abort();
    },
    [appliedKey, manual],
  );

  // 'each' mode queue: process the first waiting item, one at a time.
  const working = items.some((i) => i.status === 'working');
  const nextWaiting = items.find((i) => i.status === 'waiting');
  useEffect(() => {
    if (mode !== 'each' || working || !nextWaiting) return;
    const run = live.current.runEach;
    if (!run) return;
    const ctrl = new AbortController();
    abort.current = ctrl;
    const id = nextWaiting.id;
    const patch = (p: Partial<Item>) => setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...p } : i)));
    patch({ status: 'working', progress: 0 });
    run(nextWaiting, { signal: ctrl.signal, progress: (f) => patch({ progress: f }) }).then(
      (outputs) => {
        if (!ctrl.signal.aborted) patch({ status: 'done', progress: 1, outputs });
      },
      (err: unknown) => {
        if (ctrl.signal.aborted) return;
        patch({ status: 'failed', error: message(err, nextWaiting) });
      },
    );
  }, [mode, working, nextWaiting, message]);

  const runAllNow = async () => {
    const run = live.current.runAll;
    if (!run || !items.length) return;
    abort.current?.abort();
    const ctrl = new AbortController();
    abort.current = ctrl;
    setStale(false);
    setAllState({ status: 'working', progress: 0, outputs: [], error: null });
    try {
      const outputs = await run(items, { signal: ctrl.signal, progress: (f) => setAllState((s) => ({ ...s, progress: f })) });
      if (!ctrl.signal.aborted) {
        setAllState({ status: 'done', progress: 1, outputs, error: null });
        setView('result');
      }
    } catch (err) {
      if (!ctrl.signal.aborted) setAllState({ status: 'failed', progress: 0, outputs: [], error: message(err) });
    }
  };

  // The action button: in 'each' mode it queues the files that need (re)running.
  const blocked = props.canStart?.(items) === false;
  const runNow = () => {
    if (blocked) return;
    if (mode === 'all') return void runAllNow();
    const redo = stale;
    setStale(false);
    setItems((prev) =>
      prev.map((i) => (redo || i.status === 'idle' || i.status === 'failed' ? { ...i, status: 'waiting', progress: 0, error: null } : i)),
    );
  };

  // Keyboard: Ctrl/⌘+O opens the picker, Ctrl/⌘+Enter runs.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey)) return;
      if (e.key === 'o' || e.key === 'O') {
        e.preventDefault();
        (addRef.current ?? pickRef.current)?.click();
      } else if (e.key === 'Enter' && manual) {
        e.preventDefault();
        runNow();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const cancel = () => {
    abort.current?.abort();
    if (mode === 'each')
      setItems((prev) =>
        prev.map((i) => (i.status === 'working' || i.status === 'waiting' ? { ...i, status: 'failed', error: ui.common.cancel } : i)),
      );
    else setAllState({ status: 'waiting', progress: 0, outputs: [], error: null });
  };

  const remove = (id: string) => {
    if (items.find((i) => i.id === id)?.status === 'working') abort.current?.abort();
    setItems((prev) => prev.filter((i) => i.id !== id));
    setAllState((s) => ({ ...s, status: 'waiting', outputs: [] }));
  };
  const removeAll = () => {
    abort.current?.abort();
    setItems([]);
    setStale(false);
    setView('edit');
    setAllState({ status: 'waiting', progress: 0, outputs: [], error: null });
  };
  const move = (id: string, by: -1 | 1) => {
    // A new order means the merged result no longer matches the list.
    if (allState.status === 'done') setStale(true);
    setItems((prev) => {
      const i = prev.findIndex((x) => x.id === id);
      const j = i + by;
      if (i < 0 || j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j]!, next[i]!];
      return next;
    });
  };

  const outputs = mode === 'each' ? items.flatMap((i) => i.outputs) : allState.outputs;
  const done = mode === 'each' ? items.filter((i) => i.status === 'done') : [];
  const before = done.reduce((s, i) => s + i.file.size, 0);
  const after = done.reduce((s, i) => s + i.outputs.reduce((t, o) => t + o.blob.size, 0), 0);
  const previewItem = items.find((i) => i.id === selected && i.status === 'done') ?? done[0];
  const shownInput = items.find((i) => i.id === selected) ?? items[0];

  // When a manual run finishes, show its result.
  const busy = mode === 'each' ? items.some((i) => i.status === 'working' || i.status === 'waiting') : allState.status === 'working';
  const [wasBusy, setWasBusy] = useState(false);
  if (busy !== wasBusy) {
    setWasBusy(busy);
    if (!busy && manual && done.length > 0) setView('result');
  }

  const downloadAll = async () => {
    if (outputs.length === 1) return saveBlob(outputs[0]!.blob, outputs[0]!.name);
    setZipping(true);
    try {
      const { zipFiles } = await import('../lib/zip');
      saveBlob(await zipFiles(outputs), props.zipName);
    } finally {
      setZipping(false);
    }
  };

  const acceptAttr = useMemo(() => props.accept.join(','), [props.accept]);
  const limits = formatMessage(ui.tag, ui.file.limits, {
    types: formatList(props.acceptLabels, ui.tag),
    size: formatBytes(props.maxFileBytes, ui.tag),
  });
  const doneCount = mode === 'each' ? done.length : allState.status === 'done' ? items.length : 0;
  const canRun = !busy && !blocked && hasWork(items, mode === 'all' || stale);
  const many = props.multiple !== false;

  // ---- main column ----
  const stage = items.length > 0 ? props.stage?.(items) : null;
  const result = props.preview && previewItem?.outputs[0] ? props.preview(previewItem, previewItem.outputs[0]) : null;
  const showResult = !!result && (!stage || view === 'result');
  const drop = (big: boolean) => (
    <FileTrigger acceptedFileTypes={[acceptAttr]} allowsMultiple={many} onSelect={(fl) => fl && void addFiles([...fl])}>
      <Button className={big ? 'drop' : 'drop drop-sm'} ref={pickRef}>
        {big && (
          <svg className="doodle peek" viewBox="0 0 64 40" aria-hidden="true">
            <g className="blob">
              <path className="blob-body fill-paper" d="M6 40C3 28 8 14 22 9c14-5 30-2 36 10 3 7 4 14 3 21" />
              <circle className="dot" cx="26" cy="22" r="2.2" />
              <circle className="dot" cx="38" cy="21" r="2.2" />
              <path d="M28 29c3 3 8 3 10-1" />
              <path className="hatch" d="M16 28l4-2m24-2 4-2" />
            </g>
          </svg>
        )}
        <Icon name="upload" />
        <span>
          <strong>{props.dropLabel ?? ui.file.dropHere}</strong> {ui.file.or}{' '}
          <span className="linkish">{many ? ui.file.choose : ui.file.chooseOne}</span>
        </span>
        <small>{limits}</small>
        {big && <small>{ui.file.paste}</small>}
      </Button>
    </FileTrigger>
  );
  const inputPreview =
    shownInput && shownInput.kind.startsWith('image/') ? (
      <InputImage key={shownInput.id} file={shownInput.file} kind={shownInput.kind} fallback={drop(false)} />
    ) : null;

  const main =
    items.length === 0 ? (
      <section aria-labelledby="h-add">
        <h2 id="h-add" className="sr-only">
          {props.addLabel}
        </h2>
        {drop(true)}
      </section>
    ) : (
      <>
        {stage && result && (
          <div className="seg" role="group" aria-label={ui.file.view}>
            <Button className="seg-btn" aria-pressed={view === 'edit'} onPress={() => setView('edit')}>
              {ui.file.edit}
            </Button>
            <Button className="seg-btn" aria-pressed={view === 'result'} onPress={() => setView('result')}>
              {ui.file.result}
            </Button>
          </div>
        )}
        {/* The stage stays mounted while the result shows, so its state (a crop box…) survives switching views. */}
        {stage && (
          <div className="ws-stage" hidden={showResult}>
            {stage}
          </div>
        )}
        {showResult ? <div className="ws-result">{result}</div> : !stage && (inputPreview ?? drop(false))}
      </>
    );

  // ---- panel ----
  const summary = busy
    ? ui.file.working
    : stale
      ? ui.file.stale
      : doneCount > 0
        ? formatMessage(ui.tag, ui.file.progress, { done: doneCount, total: items.length })
        : null;
  const side = (
    <>
      <div className="ws-scroll">
        <PanelSection
          id="h-files"
          title={
            <>
              {ui.file.files}
              {items.length > 0 && <span className="ws-n">{formatNumber(items.length, ui.tag)}</span>}
            </>
          }
          extra={
            items.length > 0 && (
              <span className="actions">
                <FileTrigger acceptedFileTypes={[acceptAttr]} allowsMultiple={many} onSelect={(fl) => fl && void addFiles([...fl])}>
                  <Button className="btn btn-sm btn-ghost" ref={addRef}>
                    <Icon name={many ? 'plus' : 'upload'} />
                    <span>{many ? ui.file.addMore : ui.file.replace}</span>
                  </Button>
                </FileTrigger>
                <Button className="btn btn-sm btn-ghost" onPress={removeAll}>
                  {many ? ui.file.removeAll : ui.common.remove}
                </Button>
              </span>
            )
          }
        >
          {items.length === 0 ? (
            <p className="field-hint">{ui.file.noFiles}</p>
          ) : (
            <ul className="files" role="list">
              {items.map((it, idx) => (
                <FileRow
                  key={it.id}
                  ui={ui}
                  item={
                    mode === 'each'
                      ? it
                      : {
                          ...it,
                          status: allState.status === 'working' ? 'working' : allState.status === 'done' ? 'done' : 'idle',
                          progress: allState.progress,
                        }
                  }
                  index={idx}
                  count={items.length}
                  reorder={mode === 'all' && many}
                  showSavings={props.showSavings === true}
                  selectable={mode === 'each' && items.length > 1}
                  isSelected={shownInput?.id === it.id}
                  onSelect={() => {
                    setSelected(it.id);
                    if (it.status === 'done' && result) setView('result');
                  }}
                  onRemove={() => remove(it.id)}
                  onMove={(by) => move(it.id, by)}
                />
              ))}
            </ul>
          )}
          {rejected.length > 0 && (
            <ul className="rejected" role="alert">
              {rejected.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          )}
          {mode === 'all' && allState.error && (
            <p className="err-msg" role="alert">
              {allState.error}
            </p>
          )}
        </PanelSection>
        {mode === 'all' && allState.outputs.length > 0 && (
          <PanelSection id="h-results" title={ui.file.results}>
            <ul className="files outputs" role="list">
              {allState.outputs.map((o, i) => (
                <li className="file" key={i}>
                  <span className="fname">
                    <bdi>{o.name}</bdi>
                  </span>
                  <span className="fmeta">{formatBytes(o.blob.size, ui.tag)}</span>
                  <span className="row-actions">
                    <Button
                      className="btn btn-sm btn-ghost btn-icon"
                      aria-label={`${ui.common.download} ${o.name}`}
                      onPress={() => saveBlob(o.blob, o.name)}
                    >
                      <Icon name="download" />
                    </Button>
                  </span>
                </li>
              ))}
            </ul>
          </PanelSection>
        )}
        {props.options && items.length > 0 && (
          <PanelSection id="h-settings" title={ui.file.settings}>
            <div className="form">{props.options(items)}</div>
          </PanelSection>
        )}
        {outputs.length > 0 && !stale && (
          <div className="ws-sec">
            <SendTo
              label={ui.sendTo}
              targets={props.targets}
              kind={outputs[0]!.kind}
              items={() => outputs.filter((o) => o.kind === outputs[0]!.kind).map((o) => ({ kind: 'file', name: o.name, blob: o.blob }))}
            />
          </div>
        )}
      </div>
      <div className="ws-act" data-busy={busy || undefined}>
        {summary && (
          <p className={`ws-sum${stale ? ' is-stale' : ''}`} aria-live="polite">
            {summary}
            {props.showSavings && after > 0 && !busy && !stale && (
              <>
                {' · '}
                <span>{formatBytes(before, ui.tag)}</span> → <b>{formatBytes(after, ui.tag)}</b>{' '}
                <b className="hl">{formatPercent(after / before - 1, ui.tag)}</b>
              </>
            )}
          </p>
        )}
        <div className="ws-btns">
          {manual && (
            <Button className={canRun || !outputs.length ? 'btn btn-act ws-run' : 'btn'} onPress={runNow} isDisabled={!canRun}>
              <Icon name="play" />
              <span>{props.runLabel ?? ui.file.run}</span>
              <kbd>
                <span data-mod>Ctrl+</span>↵
              </kbd>
            </Button>
          )}
          {busy && (
            <Button className="btn" onPress={cancel}>
              {ui.common.cancel}
            </Button>
          )}
          {outputs.length > 0 && !busy && (
            <Button className={manual && canRun ? 'btn' : 'btn btn-act ws-run'} isDisabled={zipping} onPress={() => void downloadAll()}>
              <Icon name="download" />
              <span>{outputs.length > 1 ? ui.file.downloadAll : ui.common.download}</span>
            </Button>
          )}
        </div>
      </div>
    </>
  );

  return <Workspace main={main} side={side} sideLabel={ui.file.settings} footer={props.footer} />;
}

/** The picked image before it is processed; shown only once the browser has decoded it, so a damaged file never shows as a broken image. */
function InputImage(p: { file: File; kind: FileKind; fallback: ReactNode }) {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    // A pixel bomb is never decoded on the page; the tool's own run reports it as too large.
    overPixelLimit(p.file, p.kind)
      .then((big) => (big ? Promise.reject(new Error('tooLarge')) : createImageBitmap(p.file)))
      .then(
      (b) => {
        b.close();
        if (live) setOk(true);
      },
      () => live && setOk(false),
    );
    return () => {
      live = false;
    };
  }, [p.file, p.kind]);
  if (ok === null) return null;
  return ok ? <BlobImage blob={p.file} alt={p.file.name} className="ws-canvas" /> : p.fallback;
}

function FileRow(p: {
  ui: ShellStrings;
  item: Item;
  index: number;
  count: number;
  reorder: boolean;
  showSavings: boolean;
  selectable: boolean;
  isSelected: boolean;
  onSelect: () => void;
  onRemove: () => void;
  onMove: (by: -1 | 1) => void;
}) {
  const { ui, item } = p;
  const out = item.outputs[0];
  const total = item.outputs.reduce((s, o) => s + o.blob.size, 0);
  return (
    <li className={`file${p.isSelected && p.selectable ? ' is-selected' : ''}`}>
      <span className="fname">
        {p.selectable ? (
          <button type="button" className="linkish-btn" onClick={p.onSelect} aria-pressed={p.isSelected}>
            <bdi>{item.file.name}</bdi>
          </button>
        ) : (
          <bdi>{item.file.name}</bdi>
        )}
      </span>
      <span className="fmeta">
        {formatBytes(item.file.size, ui.tag)}
        {item.status === 'done' && out && p.showSavings && (
          <>
            {' → '}
            {formatBytes(total, ui.tag)}{' '}
            <span className={total <= item.file.size ? 'saved' : 'larger'}>{formatPercent(total / item.file.size - 1, ui.tag)}</span>
          </>
        )}
        {item.status === 'done' && out?.note && <> · {out.note}</>}
      </span>
      <span className={`fst${item.status === 'done' ? ' ok' : item.status === 'failed' ? ' err' : ''}`}>
        {item.status === 'done' && (
          <>
            <Icon name="check" />
            <span className="sr-only">{ui.file.done}</span>
          </>
        )}
        {item.status === 'failed' && (
          <>
            <Icon name="alert" />
            <span className="sr-only">{ui.file.failed}</span>
          </>
        )}
        {item.status === 'working' && (
          <progress max={1} value={item.progress || undefined} aria-label={`${ui.file.working} ${item.file.name}`} />
        )}
        {item.status === 'waiting' && <span>{ui.file.waiting}</span>}
      </span>
      <span className="row-actions">
        {p.reorder && (
          <>
            <Button
              className="btn btn-sm btn-ghost btn-icon"
              aria-label={`↑ ${item.file.name}`}
              isDisabled={p.index === 0}
              onPress={() => p.onMove(-1)}
            >
              <Icon name="up" />
            </Button>
            <Button
              className="btn btn-sm btn-ghost btn-icon"
              aria-label={`↓ ${item.file.name}`}
              isDisabled={p.index === p.count - 1}
              onPress={() => p.onMove(1)}
            >
              <Icon name="down" />
            </Button>
          </>
        )}
        {item.status === 'done' && !p.reorder && item.outputs.length === 1 && out ? (
          <Button
            className="btn btn-sm btn-ghost btn-icon"
            aria-label={`${ui.common.download} ${out.name}`}
            onPress={() => saveBlob(out.blob, out.name)}
          >
            <Icon name="download" />
          </Button>
        ) : null}
        <Button className="btn btn-sm btn-ghost btn-icon" aria-label={`${ui.common.remove} ${item.file.name}`} onPress={p.onRemove}>
          <Icon name="x" />
        </Button>
      </span>
      {item.error && (
        <span className="err-msg" role="alert">
          {item.error}
        </span>
      )}
    </li>
  );
}
