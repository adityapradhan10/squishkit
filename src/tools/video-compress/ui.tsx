import { useState } from 'react';
import { VideoPlayer } from '../../components/VideoPlayer';
import { VideoStage, type Loaded } from '../../components/VideoStage';
import { formatMessage } from '../../i18n/format';
import { forFile } from '../../lib/for-file';
import { formatBytes } from '../../lib/format';
import { codecLabel, formatDimensions, VIDEO_FORMATS } from '../../lib/media-labels';
import type { ToolIslandProps } from '../../lib/registry';
import { createClient } from '../../lib/worker-rpc';
import { FileShell } from '../../shells/FileShell';
import { factsOf } from './facts';
import type { Messages } from './i18n/en';
import { compressError, CONTAINER_NAME, MIME, outputName, type CompressErrorCode, type Probe } from './logic';
import manifest from './manifest';
import { CompressPanel } from './panel';
import { planFor, runKeyOf, type Plan, type Settings } from './plan';
import type { api } from './worker';
import './styles.css';

const client = () => createClient<typeof api>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
/** Two workers: replacing a file while it is being read stops the one reading it, never a run. */
const reader = client();
const runner = client();

const DEFAULTS: Settings = { goal: 'balanced', target: 25_000_000, cap: 'keep', keepAudio: true };

/** "MP4 · H.264 · 1280 × 720", and whether the target size was missed. */
function noteFor(t: Messages, tag: string, r: { plan: Plan; bytes: number }): string {
  const parts = [CONTAINER_NAME[r.plan.container], codecLabel(r.plan.codec), formatDimensions(r.plan, tag)];
  if (r.plan.target && r.bytes > r.plan.target) parts.push(t.overTarget);
  return parts.join(' · ');
}

export default function VideoCompress({ t, ui, targets }: ToolIslandProps<Messages>) {
  const [loaded, setLoaded] = useState<Loaded<Probe, CompressErrorCode> | null>(null);
  const [settings, setSettings] = useState(DEFAULTS);
  /** The file's details and what a run would do; null until it has been read. */
  const plannedFor = (id: string | undefined) => {
    const probe = forFile(loaded, id)?.probe;
    return probe ? { probe, planned: planFor(probe, settings) } : null;
  };

  return (
    <FileShell
      ui={ui}
      targets={targets}
      mode="each"
      multiple={false}
      showSavings
      zipName="compressed-videos.zip"
      accept={manifest.accepts}
      acceptLabels={VIDEO_FORMATS}
      maxFileBytes={manifest.maxFileBytes}
      addLabel={t.add}
      dropLabel={t.drop}
      runLabel={t.run}
      runKey={runKeyOf(plannedFor(loaded?.id)?.planned ?? null)}
      canStart={(files) => !!plannedFor(files[0]?.id)?.planned.plan}
      stage={(files) => (
        <VideoStage
          key={files[0]!.id}
          input={files[0]!}
          t={{ loading: t.loading, noPreview: t.noPreview, errors: t.errors }}
          loaded={forFile(loaded, files[0]!.id)}
          facts={(probe) => factsOf(t, ui.tag, probe)}
          read={(args, opts) => reader.call('probe', args, opts)}
          codeOf={(err) => compressError(err)?.code ?? 'unreadable'}
          onLoad={setLoaded}
        />
      )}
      options={(files) => {
        const now = plannedFor(files[0]?.id);
        return now && <CompressPanel t={t} tag={ui.tag} {...now} settings={settings} onChange={(c) => setSettings((s) => ({ ...s, ...c }))} />;
      }}
      runEach={async ({ id, file }, ctx) => {
        const now = plannedFor(id);
        if (!now?.planned.plan) return [];
        const { probe, planned: { plan } } = now;
        const blob = await runner.call('compress', { key: id, file, probe, plan }, { signal: ctx.signal, onProgress: ctx.progress });
        return [{ name: outputName(file.name, plan.container), blob, kind: MIME[plan.container], note: noteFor(t, ui.tag, { plan, bytes: blob.size }) }];
      }}
      errorMessage={(err) => {
        const e = compressError(err);
        return e && formatMessage(ui.tag, t.errors[e.code], { size: formatBytes(e.bytes, ui.tag) });
      }}
      preview={(_input, output) => <VideoPlayer key={output.name + output.blob.size} file={output.blob} label={t.resultLabel} noPreview={t.noPreview} />}
    />
  );
}
