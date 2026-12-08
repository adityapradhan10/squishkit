/** The settings panel: which audio track, what to save it as, and at what quality. */
import { Choices, type Choice } from '../../components/controls';
import { formatMessage } from '../../i18n/format';
import { formatList } from '../../lib/format';
import { codecLabel, formatBitrate } from '../../lib/media-labels';
import { formatTimecode } from '../../lib/timecode';
import { BITRATES, EXT, isLossy, offReason, supportFor, type Bitrate, type Encoders, type Target, type TrackInfo } from './logic';
import type { Messages } from './i18n/en';

/** The LAME source version the MP3 encoder is built from (unmodified). */
const LAME_SOURCE = 'https://sourceforge.net/projects/lame/files/lame/3.100/';

/** "AAC, Stereo, 0:04.000": what tells one track from another in a list. */
export function trackDetails(t: Messages, tag: string, track: TrackInfo): string {
  const channels = formatMessage(tag, t.channelCount, { count: track.channels });
  return formatList([codecLabel(track.codec) ?? t.unknown, channels, formatTimecode(track.duration, tag, 1)], tag, 'unit');
}

function TrackPicker(p: { t: Messages; tag: string; tracks: readonly TrackInfo[]; value: number; onChange(n: number): void }) {
  if (p.tracks.length < 2) return null;
  const options: Choice<string>[] = p.tracks.map((tr) => ({
    value: String(tr.number),
    label: formatMessage(p.tag, p.t.trackOption, { n: tr.number, details: trackDetails(p.t, p.tag, tr) }),
  }));
  return <Choices label={p.t.pickTrack} value={String(p.value)} onChange={(v) => p.onChange(Number(v))} options={options} />;
}

export interface PanelProps {
  readonly t: Messages;
  readonly tag: string;
  readonly tracks: readonly TrackInfo[];
  readonly track: TrackInfo;
  readonly encoders: Encoders;
  /** The target a run will use. */
  readonly target: Target;
  readonly bitrate: Bitrate;
  onTrack(n: number): void;
  onTarget(t: Target): void;
  onBitrate(b: Bitrate): void;
}

export function ExtractPanel(p: PanelProps) {
  const { t, tag } = p;
  const support = (target: Target) => supportFor(target, p.track, p.encoders);
  const options: Choice<Target>[] = [
    {
      value: 'copy',
      isDisabled: support('copy') !== 'ok',
      label: (
        <>
          {t.copy} <span className="xa-tag">{t.recommended}</span>
        </>
      ),
    },
    ...(
      [
        ['mp3', t.mp3],
        ['wav', t.wav],
        ['aac', t.aac],
        ['opus', t.opus],
      ] as const
    ).map(([value, label]) => ({ value, label, isDisabled: support(value) !== 'ok' })),
  ];
  const off = offReason(p.track, p.encoders);
  return (
    <>
      <TrackPicker t={t} tag={tag} tracks={p.tracks} value={p.track.number} onChange={p.onTrack} />
      <Choices<Target> label={t.format} value={p.target} onChange={p.onTarget} options={options} />
      <p className="field-hint" aria-live="polite">
        {formatMessage(tag, t.notes[p.target], { type: `.${EXT[p.track.copy ?? 'm4a']}` })}
      </p>
      {isLossy(p.target) && (
        <Choices<string>
          label={t.quality}
          value={String(p.bitrate)}
          onChange={(v) => p.onBitrate(Number(v) as Bitrate)}
          options={BITRATES.map((b) => ({ value: String(b), label: formatBitrate(b, tag) }))}
        />
      )}
      {p.target === 'mp3' && (
        <p className="field-hint">
          {t.lame}{' '}
          <a href={LAME_SOURCE} rel="noreferrer noopener" target="_blank">
            {t.lameLink}
          </a>
        </p>
      )}
      {off && <p className="field-hint">{t.off[off]}</p>}
    </>
  );
}
