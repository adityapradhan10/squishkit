import { useState } from 'react';
import { VideoPlayer } from '../../components/VideoPlayer';
import { VideoStage, type Loaded } from '../../components/VideoStage';
import { forFile } from '../../lib/for-file';
import { VIDEO_FORMATS } from '../../lib/media-labels';
import type { ToolIslandProps } from '../../lib/registry';
import { createClient } from '../../lib/worker-rpc';
import { FileShell } from '../../shells/FileShell';
import { factsOf, resultNote } from './describe';
import type { Messages } from './i18n/en';
import { convertError, MIME, outputName, type ConvertErrorCode, type Probe } from './logic';
import manifest from './manifest';
import { ConvertPanel } from './panel';
import { choose, runKeyOf, type Settings } from './plan';
import type { api } from './worker';
import './styles.css';

const startWorker = () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
/** Reading and converting each have their own worker: replacing a file stops the reading, never a run. */
const reading = createClient<typeof api>(startWorker);
const converting = createClient<typeof api>(startWorker);

const UNSET: Settings = { container: null, mode: null };

export default function VideoConvert({ t, ui, targets }: ToolIslandProps<Messages>) {
  const [loaded, setLoaded] = useState<Loaded<Probe, ConvertErrorCode> | null>(null);
  /** What was picked, for the file it was picked for: each new file starts with what suits it best. */
  const [picked, setPicked] = useState<{ id: string; settings: Settings } | null>(null);
  const stateOf = (id: string | undefined) => {
    const probe = forFile(loaded, id)?.probe;
    return probe ? { probe, choice: choose(probe, forFile(picked, id)?.settings ?? UNSET) } : null;
  };

  return (
    <FileShell
      ui={ui}
      targets={targets}
      mode="each"
      multiple={false}
      zipName="converted-videos.zip"
      accept={manifest.accepts}
      acceptLabels={VIDEO_FORMATS}
      maxFileBytes={manifest.maxFileBytes}
      addLabel={t.add}
      dropLabel={t.drop}
      runLabel={t.run}
      runKey={runKeyOf(stateOf(loaded?.id)?.choice ?? null)}
      canStart={(files) => !!stateOf(files[0]?.id)?.choice.planned.plan}
      stage={([input]) =>
        input && (
          <VideoStage
            key={input.id}
            input={input}
            t={{ loading: t.loading, noPreview: t.noPreview, errors: t.errors }}
            loaded={forFile(loaded, input.id)}
            facts={(probe) => factsOf(t, ui.tag, probe)}
            read={(args, opts) => reading.call('probe', args, opts)}
            codeOf={(err) => convertError(err) ?? 'unreadable'}
            onLoad={setLoaded}
          />
        )
      }
      options={([input]) => {
        const now = stateOf(input?.id);
        if (!input || !now) return null;
        return <ConvertPanel t={t} tag={ui.tag} {...now} onChange={(c) => setPicked((p) => ({ id: input.id, settings: { ...(forFile(p, input.id)?.settings ?? UNSET), ...c } }))} />;
      }}
      runEach={async ({ id, file }, ctx) => {
        const now = stateOf(id);
        const plan = now?.choice.planned.plan;
        if (!plan) return [];
        const blob = await converting.call('convert', { key: id, file, probe: now.probe, plan }, { signal: ctx.signal, onProgress: ctx.progress });
        return [{ name: outputName(file.name, plan.container), blob, kind: MIME[plan.container], note: resultNote(plan) }];
      }}
      errorMessage={(err) => {
        const code = convertError(err);
        return code && t.errors[code];
      }}
      preview={(_input, output) => <VideoPlayer key={output.name + output.blob.size} file={output.blob} label={t.resultLabel} noPreview={t.noResultPreview} />}
    />
  );
}
