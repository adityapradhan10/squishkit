import { useEffect, useEffectEvent, useMemo, useState } from 'react';
import { formatMessage } from '../../i18n/format';
import { forFile } from '../../lib/for-file';
import type { ToolIslandProps } from '../../lib/registry';
import { formatTimecode } from '../../lib/timecode';
import { useWorkerTask } from '../../lib/use-worker-task';
import { createClient } from '../../lib/worker-rpc';
import { FileShell, type InputFile } from '../../shells/FileShell';
import type { Messages } from './i18n/en';
import { effectiveMode, exactOf, keyframeQuery, MIME, outputName, runKeyOf, trimErrorCode, type Mode, type TrimErrorCode } from './logic';
import manifest from './manifest';
import type { Probe } from './media';
import { TrimPanel } from './panel';
import { ClipSlider, Player, PlayheadButtons, seek, type Clip } from './stage';
import type { api } from './worker';
import './styles.css';

const newWorker = () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
/** Trims. Kept apart from `prober` so a superseded keyframe lookup (which stops its worker) never stops a trim. */
const runner = createClient<typeof api>(newWorker);
/** Reads the file's details and looks up keyframes while the clip is being chosen. */
const prober = createClient<typeof api>(newWorker);
const findKeyframe = (args: { key: string; file: Blob; at: number }, signal: AbortSignal) => prober.call('keyframe', args, { signal });

/** What reading the picked file gave: its details, or why it can't be trimmed. */
type Loaded = { id: string; file: Blob } & ({ probe: Probe; error?: never } | { error: TrimErrorCode; probe?: never });

/** Reads the picked video's details once per file. */
function useProbe(input: InputFile, onLoad: (l: Loaded) => void) {
  const report = useEffectEvent(onLoad);
  const { id, file } = input;
  useEffect(() => {
    const ctrl = new AbortController();
    prober.call('probe', { key: id, file }, { signal: ctrl.signal }).then(
      (probe) => report({ id, file, probe }),
      (err: unknown) => {
        if (!ctrl.signal.aborted) report({ id, file, error: trimErrorCode(err) ?? 'unreadable' });
      },
    );
    return () => ctrl.abort();
  }, [id, file]);
}

function Stage(p: { input: InputFile; t: Messages; tag: string; clip: Clip | null; error: string | null; onLoad: (l: Loaded) => void; onRange: (s: number, e: number, at: number) => void; onVideo: (v: HTMLVideoElement | null) => void; video: HTMLVideoElement | null }) {
  useProbe(p.input, p.onLoad);
  if (p.error) return <p className="err-msg" role="alert">{p.error}</p>;
  if (!p.clip) return <p className="field-hint" aria-live="polite">{p.t.loading}</p>;
  const clip = p.clip;
  return (
    <div className="trim-stage">
      <Player file={p.input.file} label={p.input.file.name} noPreview={p.t.noPreview} onVideo={p.onVideo} />
      <ClipSlider clip={clip} t={p.t} tag={p.tag} onChange={p.onRange} />
      <PlayheadButtons t={p.t} video={p.video} onStart={(s) => p.onRange(s, clip.end, s)} onEnd={(e) => p.onRange(clip.start, e, e)} />
    </div>
  );
}

export default function VideoTrim({ t, ui, targets }: ToolIslandProps<Messages>) {
  const [mode, setMode] = useState<Mode>('fast');
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [clip, setClip] = useState<Clip | null>(null);
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const fmt = (s: number) => formatTimecode(s, ui.tag);
  const exact = exactOf(loaded?.probe);
  const used = effectiveMode(mode, exact);
  const file = loaded?.file;
  const keyArgs = useMemo(() => keyframeQuery(clip, file, used), [clip, file, used]);
  const key = useWorkerTask(findKeyframe, keyArgs, 30_000);

  const onLoad = (l: Loaded) => {
    setLoaded(l);
    setClip(l.probe ? { id: l.id, duration: l.probe.duration, start: 0, end: l.probe.duration } : null);
  };
  const keyframe = key.status === 'done' ? key.result : null;
  const setRange = (start: number, end: number, at = start) => {
    setClip((c) => (c ? { ...c, start, end } : c));
    seek(video, at);
  };

  return (
    <FileShell
      ui={ui}
      mode="each"
      multiple={false}
      accept={manifest.accepts}
      acceptLabels={['MP4', 'MOV', 'WebM', 'MKV']}
      maxFileBytes={manifest.maxFileBytes}
      addLabel={t.add}
      dropLabel={t.drop}
      runLabel={t.run}
      zipName="trimmed-videos.zip"
      targets={targets}
      runKey={runKeyOf(used, clip)}
      stage={(files) => {
        const f = files[0]!;
        const mine = forFile(loaded, f.id);
        return (
          <Stage
            key={f.id}
            input={f}
            t={t}
            tag={ui.tag}
            clip={forFile(clip, f.id)}
            error={mine?.error ? formatMessage(ui.tag, t.errors[mine.error], { duration: '' }) : null}
            onLoad={onLoad}
            onRange={setRange}
            onVideo={setVideo}
            video={video}
          />
        );
      }}
      options={(files) => {
        const c = forFile(clip, files[0]?.id);
        return (
          c && (
            <TrimPanel
              t={t}
              tag={ui.tag}
              clip={c}
              mode={used}
              exact={exact}
              keyframe={keyframe}
              onRange={(s, e) => setRange(s, e)}
              onMode={setMode}
            />
          )
        );
      }}
      runEach={async (input, ctx) => {
        const c = forFile(clip, input.id) ?? { start: 0, end: 0 };
        const r = await runner.call('trim', { key: input.id, file: input.file, start: c.start, end: c.end, mode: used }, { signal: ctx.signal, onProgress: ctx.progress });
        return [{ name: outputName(input.file.name, r.container), blob: r.blob, kind: MIME[r.container], note: formatMessage(ui.tag, t.note, { start: fmt(r.start), end: fmt(r.end) }) }];
      }}
      errorMessage={(err) => {
        const code = trimErrorCode(err);
        return code && formatMessage(ui.tag, t.errors[code], { duration: fmt(clip?.duration ?? 0) });
      }}
      preview={(_input, output) => <Player file={output.blob} label={t.resultLabel} noPreview={t.noPreview} onVideo={() => {}} />}
    />
  );
}
