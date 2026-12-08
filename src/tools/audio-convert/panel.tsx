/** The settings panel: the new format, its quality, and what to know before converting. */
import { Check, Choices } from '../../components/controls';
import { formatMessage } from '../../i18n/format';
import { formatBitrate } from '../../lib/media-labels';
import { blockedLines } from './describe';
import type { Messages } from './i18n/en';
import { BITRATES, OUTPUT, panelState, TARGETS, type Bitrate, type Info, type Settings, type Target } from './logic';

/** The LAME source version the MP3 encoder is built from (unmodified). */
const LAME_SOURCE = 'https://sourceforge.net/projects/lame/files/lame/3.100/';

interface PanelProps {
  readonly t: Messages;
  readonly tag: string;
  /** The files read so far. */
  readonly infos: readonly Info[];
  readonly settings: Settings;
  onChange(change: Partial<Settings>): void;
}

function Quality({ t, tag, settings, onChange, bitrate, shrink }: Omit<PanelProps, 'infos'> & { bitrate: boolean; shrink: boolean }) {
  return (
    <>
      {bitrate && (
        <Choices<string>
          label={t.quality}
          value={String(settings.bitrate)}
          onChange={(v) => onChange({ bitrate: Number(v) as Bitrate })}
          options={BITRATES.map((b) => ({ value: String(b), label: formatBitrate(b, tag) }))}
        />
      )}
      {shrink && (
        <Check isSelected={settings.shrink} onChange={(on) => onChange({ shrink: on })}>
          {formatMessage(tag, t.shrink, { format: OUTPUT[settings.target].name })}
        </Check>
      )}
    </>
  );
}

export function ConvertPanel(p: PanelProps) {
  const { t, tag, settings } = p;
  const { target } = settings;
  const state = panelState(p.infos, settings);
  return (
    <>
      <div className="ac-group">
        <Choices<Target>
          label={t.convertTo}
          value={target}
          onChange={(v) => p.onChange({ target: v })}
          // The picked format stays on, or the keyboard couldn't reach the group; the reason is below.
          options={TARGETS.map((value) => ({ value, label: OUTPUT[value].name, isDisabled: value !== target && !!state.blocked[value] }))}
        />
        <div className="ac-group" aria-live="polite">
          {[t.about[target], ...blockedLines(t, tag, state.blocked)].map((line) => (
            <p className="field-hint" key={line}>
              {line}
            </p>
          ))}
        </div>
      </div>
      <Quality t={t} tag={tag} settings={settings} onChange={p.onChange} bitrate={state.bitrate} shrink={state.shrink} />
      <div className="ac-group" aria-live="polite">
        {state.notes.map((note) => (
          <p className="field-hint" key={note}>
            {t.notes[note]}
          </p>
        ))}
        {target === 'mp3' && state.encodes && (
          <p className="field-hint">
            {t.lame}{' '}
            <a href={LAME_SOURCE} rel="noreferrer noopener" target="_blank">
              {t.lameLink}
            </a>
          </p>
        )}
      </div>
    </>
  );
}
