/** The settings panel: how small, what size of picture, whether to keep the sound, and what that will give. */
import { Choices, NumberInput } from '../../components/controls';
import { formatMessage } from '../../i18n/format';
import { formatBytes, formatPercent } from '../../lib/format';
import { codecLabel } from '../../lib/media-labels';
import type { Messages } from './i18n/en';
import { capsFor, CONTAINER_NAME, type Cap, type Probe } from './logic';
import { capFor, type Goal, type Plan, type Planned, type Settings } from './plan';

const MB = 1_000_000;

function SavedAs({ t, tag, plan }: { t: Messages; tag: string; plan: Plan }) {
  const names = { container: CONTAINER_NAME[plan.container], video: codecLabel(plan.codec) ?? '' };
  const text = plan.audio.mode === 'none' ? formatMessage(tag, t.savedAsSilent, names) : formatMessage(tag, t.savedAs, { ...names, audio: codecLabel(plan.audio.codec) ?? '' });
  return <p className="field-hint">{text}</p>;
}

function Outcome({ t, tag, plan, bytes }: { t: Messages; tag: string; plan: Plan; bytes: number }) {
  return (
    <div className="vc-outcome" aria-live="polite">
      <p className="vc-estimate">
        {t.estimate} <b>{formatMessage(tag, t.about, { size: formatBytes(plan.estimate, tag) })}</b>{' '}
        {plan.estimate < bytes && <span className="saved">{formatPercent(plan.estimate / bytes - 1, tag)}</span>}
      </p>
      <SavedAs t={t} tag={tag} plan={plan} />
      {plan.container === 'webm' && <p className="field-hint">{t.webm}</p>}
      {plan.warning && <p className="field-hint">{t.warnings[plan.warning]}</p>}
    </div>
  );
}

/** The largest size, in megabytes. */
function TargetSize({ t, tag, settings, onChange }: Pick<PanelProps, 't' | 'tag' | 'settings' | 'onChange'>) {
  if (settings.goal !== 'target') return null;
  return (
    <NumberInput
      label={t.target}
      hint={t.targetHint}
      value={settings.target / MB}
      onChange={(mb) => onChange({ target: Math.round(mb * MB) })}
      minValue={0.01}
      maxValue={2000}
      locale={tag}
      formatOptions={{ style: 'unit', unit: 'megabyte', maximumFractionDigits: 2 }}
    />
  );
}

export interface PanelProps {
  readonly t: Messages;
  readonly tag: string;
  readonly probe: Probe;
  readonly settings: Settings;
  readonly planned: Planned;
  onChange(change: Partial<Settings>): void;
}

export function CompressPanel({ t, tag, probe, settings, planned, onChange }: PanelProps) {
  const caps = capsFor(probe);
  return (
    <>
      <Choices<Goal>
        label={t.goal}
        value={settings.goal}
        onChange={(goal) => onChange({ goal })}
        options={(['small', 'balanced', 'high', 'target'] as const).map((value) => ({ value, label: t.goals[value] }))}
      />
      <TargetSize t={t} tag={tag} settings={settings} onChange={onChange} />
      {caps.length > 1 && (
        <Choices<Cap>
          label={t.resolution}
          value={capFor(probe, settings.cap)}
          onChange={(cap) => onChange({ cap })}
          options={caps.map((value) => ({ value, label: value === 'keep' ? t.keepSize : `${value}p` }))}
        />
      )}
      {probe.audio && (
        <Choices
          label={t.sound}
          value={settings.keepAudio ? 'keep' : 'remove'}
          onChange={(v) => onChange({ keepAudio: v === 'keep' })}
          options={[
            { value: 'keep', label: t.keepSound },
            { value: 'remove', label: t.removeSound },
          ]}
        />
      )}
      {planned.plan ? (
        <Outcome t={t} tag={tag} plan={planned.plan} bytes={probe.bytes} />
      ) : (
        <p className="err-msg" role="alert">
          {formatMessage(tag, t.problems[planned.problem], { size: formatBytes(probe.bytes, tag) })}
        </p>
      )}
    </>
  );
}
