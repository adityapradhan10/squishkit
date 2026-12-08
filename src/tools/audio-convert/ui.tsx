import { useState } from 'react';
import { AudioPlayer } from '../../components/AudioPlayer';
import type { ToolIslandProps } from '../../lib/registry';
import { useFileProbe } from '../../lib/use-file-probe';
import { createClients } from '../../lib/worker-rpc';
import { FileShell, type InputFile } from '../../shells/FileShell';
import { factsOf, outcomeOf } from './describe';
import type { Messages } from './i18n/en';
import { errorCode, OUTPUT, outputName, planFor, runKeyOf, type ErrorCode, type Info, type Settings } from './logic';
import manifest from './manifest';
import { ConvertPanel } from './panel';
import type { api } from './worker';
import './styles.css';

const startWorker = () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
/** Reading and converting each have their own worker: removing a file stops the reading, never a run. */
const [reading, converting] = createClients<typeof api>(startWorker);

const FORMATS = ['MP3', 'M4A', 'AAC', 'WAV', 'FLAC', 'Ogg', 'Opus', 'MP4', 'MOV', 'WebM', 'MKV'] as const;

/** What reading a file gave: its details, or why it can't be used. */
type Loaded = Info | ErrorCode;

interface RowProps {
  readonly t: Messages;
  readonly tag: string;
  readonly input: InputFile;
  readonly loaded: Loaded | undefined;
  readonly settings: Settings;
  onLoad(id: string, loaded: Loaded): void;
}

/** One file: its name, its details, and what converting does to it. */
function FileRow({ t, tag, input, loaded, settings, onLoad }: RowProps) {
  useFileProbe(input, ({ file }, opts) => reading.call('probe', { file }, opts), {
    done: (id, _file, info) => onLoad(id, info),
    failed: (id, _file, err) => onLoad(id, errorCode(err) ?? 'unreadable'),
  });
  return (
    <li className="ac-file">
      <bdi className="ac-name">{input.file.name}</bdi>
      <RowDetails t={t} tag={tag} loaded={loaded} settings={settings} />
    </li>
  );
}

function RowDetails({ t, tag, loaded, settings }: Pick<RowProps, 't' | 'tag' | 'loaded' | 'settings'>) {
  if (!loaded) return <p className="field-hint">{t.loading}</p>;
  if (typeof loaded === 'string')
    return (
      <p className="err-msg" role="alert">
        {t.errors[loaded]}
      </p>
    );
  const plan = planFor(loaded, settings);
  return (
    <>
      <ul className="ac-facts" role="list">
        {factsOf(t, tag, loaded).map((fact) => (
          <li key={fact}>{fact}</li>
        ))}
      </ul>
      <p className={plan.action === 'off' ? 'err-msg' : 'ac-outcome'}>
        {outcomeOf(t, tag, { info: loaded, plan, target: settings.target })}
      </p>
    </>
  );
}

/** Whether a file can be converted, as far as is known: one that is still being read may be. */
const mayRun = (loaded: Loaded | undefined, settings: Settings) =>
  !loaded || (typeof loaded !== 'string' && planFor(loaded, settings).action !== 'off');

export default function AudioConvert({ t, ui, targets }: ToolIslandProps<Messages>) {
  const [loaded, setLoaded] = useState<Readonly<Record<string, Loaded>>>({});
  const [settings, setSettings] = useState<Settings>({ target: 'mp3', bitrate: 192, shrink: false });
  const { target } = settings;
  return (
    <FileShell
      ui={ui}
      targets={targets}
      mode="each"
      zipName="converted-audio.zip"
      accept={manifest.accepts}
      acceptLabels={FORMATS}
      maxFileBytes={manifest.maxFileBytes}
      addLabel={t.add}
      dropLabel={t.drop}
      runLabel={t.run}
      runKey={runKeyOf(settings)}
      canStart={(files) => files.some((f) => mayRun(loaded[f.id], settings))}
      stage={(files) => (
        <section className="ac-stage" aria-labelledby="ac-files">
          <h2 id="ac-files">{t.filesTitle}</h2>
          <ul className="card ac-files" role="list">
            {files.map((f) => (
              <FileRow
                key={f.id}
                t={t}
                tag={ui.tag}
                input={f}
                loaded={loaded[f.id]}
                settings={settings}
                onLoad={(id, l) => setLoaded((prev) => ({ ...prev, [id]: l }))}
              />
            ))}
          </ul>
        </section>
      )}
      options={(files) => (
        <ConvertPanel
          t={t}
          tag={ui.tag}
          infos={files.map((f) => loaded[f.id]).filter((l): l is Info => typeof l === 'object')}
          settings={settings}
          onChange={(change) => setSettings((s) => ({ ...s, ...change }))}
        />
      )}
      runEach={async ({ file }, ctx) => {
        const { blob, info, plan } = await converting.call('convert', { file, settings }, { signal: ctx.signal, onProgress: ctx.progress });
        return [
          { name: outputName(file.name, target), blob, kind: OUTPUT[target].mime, note: outcomeOf(t, ui.tag, { info, plan, target }) },
        ];
      }}
      errorMessage={(err) => {
        const code = errorCode(err);
        return code && t.errors[code];
      }}
      preview={(input, output) => (
        <section className="ac-stage" aria-labelledby="ac-result">
          <h2 id="ac-result">
            <bdi>{output.name}</bdi>
          </h2>
          <AudioPlayer key={input.id} file={output.blob} label={t.resultLabel} noPreview={t.noPreview} />
        </section>
      )}
    />
  );
}
