import { useEffect, useEffectEvent, useState } from 'react';
import { useObjectUrl } from '../../components/BlobImage';
import { formatMessage } from '../../i18n/format';
import { formatNumber } from '../../lib/format';
import { forFile } from '../../lib/for-file';
import type { ToolIslandProps } from '../../lib/registry';
import { formatTimecode } from '../../lib/timecode';
import { createClient } from '../../lib/worker-rpc';
import { FileShell, type InputFile } from '../../shells/FileShell';
import type { Messages } from './i18n/en';
import {
  codecLabel,
  DEFAULT_BITRATE,
  choose,
  extractErrorCode,
  languageLabel,
  MIME,
  outputName,
  runKeyOf,
  type Bitrate,
  type ExtractErrorCode,
  type Probe,
  type Target,
  type TrackInfo,
} from './logic';
import manifest from './manifest';
import { ExtractPanel } from './panel';
import type { api } from './worker';
import './styles.css';

const worker = () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
// Two clients, because replacing the file stops the reading worker and must never stop a run.
const [runner, prober] = [createClient<typeof api>(worker), createClient<typeof api>(worker)];

/** What reading the picked file gave: its audio tracks, or why it can't be used. */
interface Loaded {
  readonly id: string;
  readonly probe?: Probe;
  readonly error?: ExtractErrorCode;
}

/** Reads the picked video's audio tracks once per file. */
function useProbe(input: InputFile, onLoad: (l: Loaded) => void) {
  const report = useEffectEvent(onLoad);
  const { id, file } = input;
  useEffect(() => {
    const ctrl = new AbortController();
    const read = prober.call('probe', { key: id, file }, { signal: ctrl.signal });
    read.then((probe) => report({ id, probe })).catch((err: unknown) => {
      if (!ctrl.signal.aborted) report({ id, error: extractErrorCode(err) ?? 'unreadable' });
    });
    return () => ctrl.abort();
  }, [id, file]);
}

function Facts(p: { t: Messages; tag: string; track: TrackInfo }) {
  const { t, tag, track } = p;
  const rows: [string, string][] = [
    [t.codec, codecLabel(track.codec) ?? t.unknown],
    [t.channels, formatMessage(tag, t.channelCount, { count: track.channels })],
    [t.rate, formatMessage(tag, t.hz, { value: formatNumber(track.sampleRate, tag) })],
    [t.length, formatTimecode(track.duration, tag)],
  ];
  if (track.language) rows.push([t.language, languageLabel(track.language, tag)]);
  return (
    <dl className="kv">
      {rows.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Stage(p: { input: InputFile; t: Messages; tag: string; loaded: Loaded | null; picked: number; error: string | null; onLoad: (l: Loaded) => void }) {
  useProbe(p.input, p.onLoad);
  if (p.error) return <p className="err-msg" role="alert">{p.error}</p>;
  const tracks = p.loaded?.probe?.tracks;
  if (!tracks) return <p className="field-hint" aria-live="polite">{p.t.loading}</p>;
  const many = tracks.length > 1;
  return (
    <div className="xa-stage">
      <h2 className="xa-heading">{p.t.tracksTitle}</h2>
      {tracks.map((track) => (
        <section key={track.number} className={`card xa-track${many && track.number === p.picked ? ' is-picked' : ''}`} aria-label={formatMessage(p.tag, p.t.track, { n: track.number })}>
          {many && <h3>{formatMessage(p.tag, p.t.track, { n: track.number })}</h3>}
          <Facts t={p.t} tag={p.tag} track={track} />
        </section>
      ))}
    </div>
  );
}

function Listen(p: { blob: Blob; label: string; noPreview: string }) {
  const url = useObjectUrl(p.blob);
  const [broken, setBroken] = useState(false);
  if (broken) return <p className="field-hint">{p.noPreview}</p>;
  return <div className="xa-audio">{url && <audio src={url} controls preload="metadata" aria-label={p.label} onError={() => setBroken(true)} />}</div>;
}

export default function ExtractAudio({ t, ui, targets }: ToolIslandProps<Messages>) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [target, setTarget] = useState<Target>('copy');
  const [trackNumber, setTrackNumber] = useState(1);
  const [bitrate, setBitrate] = useState<Bitrate>(DEFAULT_BITRATE);
  const mine = (id: string | undefined) => forFile(loaded, id);

  const choice = (id: string | undefined) => choose(mine(id)?.probe, trackNumber, target);
  const now = choice(loaded?.id);

  return (
    <FileShell
      ui={ui}
      targets={targets}
      zipName="extracted-audio.zip"
      addLabel={t.add}
      dropLabel={t.drop}
      runLabel={t.run}
      accept={manifest.accepts}
      acceptLabels={['MP4', 'MOV', 'WebM', 'MKV']}
      maxFileBytes={manifest.maxFileBytes}
      mode="each"
      multiple={false}
      runKey={runKeyOf(now.used, now.number, bitrate)}
      stage={(files) => {
        const f = files[0]!;
        const l = mine(f.id);
        return (
          <Stage
            key={f.id}
            input={f}
            t={t}
            tag={ui.tag}
            loaded={l}
            picked={choice(f.id).track?.number ?? 1}
            error={l?.error ? formatMessage(ui.tag, t.errors[l.error]) : null}
            onLoad={(next) => {
              setLoaded(next);
              setTrackNumber(1);
            }}
          />
        );
      }}
      options={(files) => {
        const { probe, track, used } = choice(files[0]?.id);
        return (
          probe &&
          track && (
            <ExtractPanel t={t} tag={ui.tag} tracks={probe.tracks} track={track} encoders={probe.encoders} target={used} bitrate={bitrate} onTrack={setTrackNumber} onTarget={setTarget} onBitrate={setBitrate} />
          )
        );
      }}
      runEach={async (input, ctx) => {
        const { number, duration, used } = choice(input.id);
        const r = await runner.call('extract', { key: input.id, file: input.file, track: number, target: used, bitrate }, { signal: ctx.signal, onProgress: ctx.progress });
        const length = formatTimecode(duration, ui.tag);
        return [{ name: outputName(input.file.name, r.kind), blob: r.blob, kind: MIME[r.kind], note: formatMessage(ui.tag, t.note, { codec: codecLabel(r.codec) ?? t.unknown, length }) }];
      }}
      errorMessage={(err) => {
        const code = extractErrorCode(err);
        return code && formatMessage(ui.tag, t.errors[code]);
      }}
      preview={(_input, output) => <Listen blob={output.blob} label={t.resultLabel} noPreview={t.noPreview} />}
    />
  );
}
