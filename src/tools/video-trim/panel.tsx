/** The settings panel: start and end as typed timecodes, the cut mode, and what the cut will do. */
import { useState } from 'react';
import { FieldError, Input, Label, TextField } from 'react-aria-components';
import { Choices } from '../../components/controls';
import { formatMessage } from '../../i18n/format';
import { checkRange, formatTimecode, parseTimecode } from '../../lib/timecode';
import type { Messages } from './i18n/en';
import { modeNotes, type ExactSupport, type Mode } from './logic';
import type { Clip } from './stage';

/**
 * A time typed as minutes:seconds. The text is checked when the field is left or Enter is pressed,
 * so a half-typed time is never applied; a time that can't be read stays, marked, until fixed.
 */
/** `hint` is the id of the shared format hint. */
function TimeField(p: { label: string; hint: string; invalid: string; value: number; tag: string; onCommit: (seconds: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const [bad, setBad] = useState(false);
  const commit = () => {
    const v = draft === null ? null : parseTimecode(draft);
    setBad(draft !== null && v === null);
    if (v === null) return;
    setDraft(null);
    p.onCommit(v);
  };
  return (
    <TextField
      className="field"
      value={draft ?? formatTimecode(p.value, p.tag)}
      onChange={setDraft}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && commit()}
      isInvalid={bad}
      validationBehavior="aria"
    >
      <Label className="field-label">{p.label}</Label>
      {/* Timecodes read left to right in every language. */}
      <Input className="input trim-time" dir="ltr" autoComplete="off" spellCheck={false} aria-describedby={p.hint} />
      <FieldError className="err-msg">{p.invalid}</FieldError>
    </TextField>
  );
}

export interface PanelProps {
  readonly t: Messages;
  readonly tag: string;
  readonly clip: Clip;
  readonly mode: Mode;
  readonly exact: ExactSupport;
  /** The keyframe a fast cut starts at, once known. */
  readonly keyframe: number | null;
  onRange(start: number, end: number): void;
  onMode(mode: Mode): void;
}

export function TrimPanel({ t, tag, clip, mode, exact, keyframe, onRange, onMode }: PanelProps) {
  const fmt = (s: number) => formatTimecode(s, tag);
  const problem = checkRange(clip.start, clip.end, clip.duration);
  const notes = modeNotes(mode, exact, { start: clip.start, keyframe });
  const field = { hint: 'trim-time-hint', invalid: t.errors.time, tag };
  return (
    <>
      <div className="pair">
        <TimeField {...field} label={t.start} value={clip.start} onCommit={(s) => onRange(s, clip.end)} />
        <TimeField {...field} label={t.end} value={clip.end} onCommit={(e) => onRange(clip.start, e)} />
      </div>
      <p id="trim-time-hint" className="field-hint">
        {t.timeHint}
      </p>
      {problem ? (
        <p className="err-msg" role="alert">
          {formatMessage(tag, t.errors[problem], { duration: fmt(clip.duration) })}
        </p>
      ) : (
        <p className="field-hint" aria-live="polite">
          {formatMessage(tag, t.length, { length: fmt(clip.end - clip.start), total: fmt(clip.duration) })}
        </p>
      )}
      <Choices<Mode>
        label={t.mode}
        value={mode}
        onChange={onMode}
        options={[
          { value: 'fast', label: t.fast },
          { value: 'exact', label: t.exact, isDisabled: exact !== 'ok' },
        ]}
      />
      {notes.note && (
        <p className="field-hint" aria-live="polite">
          {formatMessage(tag, t.notes[notes.note], { time: fmt(keyframe ?? clip.start) })}
        </p>
      )}
      {notes.off && <p className="field-hint">{t.exactOff[notes.off]}</p>}
    </>
  );
}
