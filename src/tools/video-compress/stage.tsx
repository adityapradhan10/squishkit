/** The work area: the picked video in the browser's own player, and its details. Reads them once per file. */
import { KeyValues } from '../../components/KeyValues';
import { VideoPlayer } from '../../components/VideoPlayer';
import { formatBytes, formatNumber } from '../../lib/format';
import { codecLabel, formatBitrate } from '../../lib/media-labels';
import { formatTimecode } from '../../lib/timecode';
import { useFileProbe } from '../../lib/use-file-probe';
import type { InputFile } from '../../shells/FileShell';
import type { Messages } from './i18n/en';
import { compressError, totalBitrate, type CompressErrorCode, type Probe, type Size } from './logic';

/** What reading the picked file gave: its details, or why it can't be used. */
export type Loaded = { readonly id: string } & ({ readonly probe: Probe; readonly error?: never } | { readonly error: CompressErrorCode; readonly probe?: never });

/** "1280 × 720": always width first, so it is kept left to right, and on one line. */
export function dimensions(s: Size, tag: string): string {
  const [w, h] = [s.width, s.height].map((n) => formatNumber(n, tag, { useGrouping: false }));
  return `\u2066${w}\u00a0×\u00a0${h}\u2069`;
}

function Facts({ t, tag, probe }: { t: Messages; tag: string; probe: Probe }) {
  const audio = probe.audio ? (codecLabel(probe.audio.codec) ?? t.unknown) : t.none;
  return (
    <KeyValues
      rows={[
        [t.size, formatBytes(probe.bytes, tag)],
        [t.length, formatTimecode(probe.duration, tag, 1)],
        [t.resolution, dimensions(probe, tag)],
        [t.video, codecLabel(probe.codec) ?? t.unknown],
        [t.audio, audio],
        [t.bitrate, formatBitrate(totalBitrate(probe) / 1000, tag)],
      ]}
    />
  );
}

interface StageProps {
  readonly input: InputFile;
  readonly t: Messages;
  readonly tag: string;
  readonly loaded: Loaded | null;
  read(args: { key: string; file: Blob }, opts: { signal: AbortSignal }): Promise<Probe>;
  onLoad(l: Loaded): void;
}

export function Stage({ input, t, tag, loaded, read, onLoad }: StageProps) {
  useFileProbe(input, read, {
    done: (id, _file, probe) => onLoad({ id, probe }),
    failed: (id, _file, err) => onLoad({ id, error: compressError(err)?.code ?? 'unreadable' }),
  });
  if (loaded?.error) return <p className="err-msg" role="alert">{t.errors[loaded.error]}</p>;
  if (!loaded?.probe) return <p className="field-hint" aria-live="polite">{t.loading}</p>;
  return (
    <div className="vc-stage">
      <VideoPlayer file={input.file} label={input.file.name} noPreview={t.noPreview} />
      <Facts t={t} tag={tag} probe={loaded.probe} />
    </div>
  );
}
