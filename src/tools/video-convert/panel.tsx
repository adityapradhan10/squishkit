/** The settings panel: the new format, how far to go for compatibility, and what that does to each track. */
import { Choices } from '../../components/controls';
import { KeyValues } from '../../components/KeyValues';
import { blockedLines, summaryOf, tracksOf } from './describe';
import type { Messages } from './i18n/en';
import { CONTAINER_NAME, CONTAINERS, type Probe } from './logic';
import { losesSound, type Choice, type Mode, type Plan, type Problem, type Settings } from './plan';

interface PanelProps {
  readonly t: Messages;
  readonly tag: string;
  readonly probe: Probe;
  readonly choice: Choice;
  onChange(change: Partial<Settings>): void;
}

/** Choices of which some may be off, with the reasons under them. */
function Options<V extends string>(p: { t: Messages; tag: string; label: string; value: V; options: readonly { value: V; label: string; problem: Problem | null }[]; onChange: (v: V) => void }) {
  return (
    <div className="cv-group">
      <Choices<V> label={p.label} value={p.value} onChange={p.onChange} options={p.options.map(({ value, label, problem }) => ({ value, label, isDisabled: problem !== null }))} />
      {blockedLines(p.t, p.tag, p.options.map((o) => [o.label, o.problem])).map((line) => (
        <p className="field-hint" key={line}>{line}</p>
      ))}
    </div>
  );
}

function Outcome({ t, tag, plan, probe }: { t: Messages; tag: string; plan: Plan; probe: Probe }) {
  const hints = [...(plan.container === 'webm' || plan.container === 'mkv' ? [t.reach[plan.container]] : []), ...plan.notes.map((n) => t.notes[n])];
  return (
    <div className="cv-outcome" aria-live="polite">
      <p className="cv-summary">{summaryOf(t, plan)}</p>
      <KeyValues rows={tracksOf(t, tag, { plan, probe })} />
      {plan.tracks.some((x) => x.action === 'drop') && <p className="err-msg">{losesSound(plan) ? t.noSound : t.dropped}</p>}
      {hints.map((h) => (
        <p className="field-hint" key={h}>{h}</p>
      ))}
    </div>
  );
}

export function ConvertPanel({ t, tag, probe, choice, onChange }: PanelProps) {
  const { containers, modes, planned } = choice;
  return (
    <>
      <Options t={t} tag={tag} label={t.convertTo} value={choice.container} onChange={(container) => onChange({ container })} options={CONTAINERS.map((value) => ({ value, label: CONTAINER_NAME[value], problem: containers[value] }))} />
      {modes && <Options<Mode> t={t} tag={tag} label={t.codecs} value={choice.mode} onChange={(mode) => onChange({ mode })} options={(['keep', 'wide'] as const).map((value) => ({ value, label: t.modes[value], problem: modes[value] }))} />}
      {planned.plan ? <Outcome t={t} tag={tag} plan={planned.plan} probe={probe} /> : <p className="err-msg" role="alert">{t.nothing}</p>}
    </>
  );
}
