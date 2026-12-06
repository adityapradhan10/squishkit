/**
 * Form controls in the notebook style, built on react-aria-components (keyboard, RTL and screen
 * reader behaviour come from there). Labels sit above inputs; choices are bordered boxes.
 */
import { useId, useLayoutEffect, useRef, type ReactNode, type SelectHTMLAttributes } from 'react';
import {
  CheckboxButton,
  CheckboxField,
  Input,
  Label,
  NumberField as AriaNumberField,
  RadioButton,
  RadioField,
  RadioGroup,
  Slider as AriaSlider,
  SliderOutput,
  SliderThumb,
  SliderTrack,
  Text,
  TextField as AriaTextField,
  FieldError,
  I18nProvider,
} from 'react-aria-components';
import { Icon } from './Icon';

export interface Choice<V extends string> {
  readonly value: V;
  readonly label: ReactNode;
  readonly isDisabled?: boolean;
}

export function Choices<V extends string>(props: {
  label: string;
  hint?: string;
  value: V;
  onChange: (v: V) => void;
  options: readonly Choice<V>[];
}) {
  const list = useRef<HTMLDivElement>(null);
  useFitChoices(list);
  return (
    <RadioGroup className="field" value={props.value} onChange={(v) => props.onChange(v as V)}>
      <Label className="field-label">
        {props.label}
        {props.hint && <span className="field-hint">{props.hint}</span>}
      </Label>
      <div className="choices" ref={list}>
        {props.options.map((o) => (
          <RadioField key={o.value} value={o.value} className="choice-field" isDisabled={o.isDisabled ?? false}>
            <RadioButton className="choice">
              <span className="radio" aria-hidden="true" />
              {o.label}
            </RadioButton>
          </RadioField>
        ))}
      </div>
    </RadioGroup>
  );
}

/**
 * Widens the columns of a group of choice boxes so the longest word of any label fits (a label like
 * CONSTANT_CASE can't wrap). Labels may change with the language or live counts, so it re-measures
 * after each render, but only writes when the width changes.
 */
function useFitChoices(ref: { readonly current: HTMLDivElement | null }) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      const boxes = [...el.querySelectorAll<HTMLElement>('.choice')];
      for (const b of boxes) b.style.inlineSize = 'min-content';
      const need = Math.ceil(Math.max(0, ...boxes.map((b) => b.getBoundingClientRect().width)));
      for (const b of boxes) b.style.removeProperty('inline-size');
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const value = need > 8.5 * rem ? `${need}px` : '';
      if (el.style.getPropertyValue('--choice-min') !== value) {
        if (value) el.style.setProperty('--choice-min', value);
        else el.style.removeProperty('--choice-min');
      }
    };
    fit();
    let live = true;
    void document.fonts?.ready.then(() => live && fit());
    return () => {
      live = false;
    };
  });
}

export function Check(props: { children: ReactNode; isSelected: boolean; onChange: (v: boolean) => void; isDisabled?: boolean }) {
  return (
    <CheckboxField className="check-field" isSelected={props.isSelected} onChange={props.onChange} isDisabled={props.isDisabled ?? false}>
      <CheckboxButton className="check">
        <span className="box" aria-hidden="true">
          {props.isSelected && <Icon name="check" />}
        </span>
        <span>{props.children}</span>
      </CheckboxButton>
    </CheckboxField>
  );
}

export function NumberInput(props: {
  label: string;
  hint?: string;
  value: number;
  onChange: (v: number) => void;
  minValue?: number;
  maxValue?: number;
  step?: number;
  suffix?: string;
  /** The page's BCP 47 tag, so numbers are formatted and parsed like the rest of the page. */
  locale: string;
  formatOptions?: Intl.NumberFormatOptions;
}) {
  return (
    <I18nProvider locale={props.locale}>
      <AriaNumberField
        className="field"
        value={props.value}
        onChange={(v) => {
          if (Number.isFinite(v)) props.onChange(v);
        }}
        {...(props.minValue !== undefined && { minValue: props.minValue })}
        {...(props.maxValue !== undefined && { maxValue: props.maxValue })}
        {...(props.step !== undefined && { step: props.step })}
        {...(props.formatOptions && { formatOptions: props.formatOptions })}
      >
        <Label className="field-label">{props.label}</Label>
        <div className="num">
          <Input className="input" />
          {props.suffix && <span className="field-hint">{props.suffix}</span>}
        </div>
        {props.hint && (
          <Text slot="description" className="field-hint">
            {props.hint}
          </Text>
        )}
      </AriaNumberField>
    </I18nProvider>
  );
}

export function Slider(props: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  minValue: number;
  maxValue: number;
  step?: number;
  locale: string;
}) {
  return (
    <I18nProvider locale={props.locale}>
      <AriaSlider
        className="field"
        value={props.value}
        onChange={props.onChange}
        minValue={props.minValue}
        maxValue={props.maxValue}
        step={props.step ?? 1}
      >
        <div className="field-label">
          <Label>{props.label}</Label>
          <SliderOutput className="slider-out" />
        </div>
        <SliderTrack className="slider-track">
          {({ state }) => (
            <>
              <div className="slider-fill" style={{ inlineSize: `${state.getThumbPercent(0) * 100}%` }} />
              <SliderThumb className="slider-thumb" />
            </>
          )}
        </SliderTrack>
      </AriaSlider>
    </I18nProvider>
  );
}

export function TextInput(props: {
  label: string;
  hint?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  /** Shown under the field and marks it invalid. */
  error?: string | null;
  dir?: 'ltr' | 'rtl' | 'auto';
}) {
  return (
    <AriaTextField className="field" value={props.value} onChange={props.onChange} isInvalid={!!props.error} validationBehavior="aria">
      <Label className="field-label">{props.label}</Label>
      <Input className="input" {...(props.placeholder && { placeholder: props.placeholder })} {...(props.dir && { dir: props.dir })} />
      {props.hint && (
        <Text slot="description" className="field-hint">
          {props.hint}
        </Text>
      )}
      <FieldError className="err-msg">{props.error}</FieldError>
    </AriaTextField>
  );
}

/** A native date picker (the browser shows it in the user's own calendar format). Value is YYYY-MM-DD. */
export function DateInput(props: { label: string; value: string; onChange: (v: string) => void; hint?: string }) {
  const id = useId();
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {props.label}
      </label>
      <input id={id} className="input" type="date" min="0001-01-01" max="9999-12-31" value={props.value} onChange={(e) => props.onChange(e.target.value)} {...(props.hint && { 'aria-describedby': `${id}-hint` })} />
      {props.hint && (
        <span id={`${id}-hint`} className="field-hint">
          {props.hint}
        </span>
      )}
    </div>
  );
}

/** A native select with our own chevron (the browser's sits too close to the edge and differs per browser). */
export function SelectBox({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="select">
      <select className={className ? `input ${className}` : 'input'} {...props} />
      <Icon name="chevron" />
    </div>
  );
}

/** A native select, for long lists (dialects, languages…) where radio cards would be too many. */
export function Select<V extends string>(props: { label: string; value: V; onChange: (v: V) => void; options: readonly Choice<V>[]; hint?: string }) {
  const id = useId();
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {props.label}
      </label>
      <SelectBox id={id} value={props.value} onChange={(e) => props.onChange(e.target.value as V)} {...(props.hint && { 'aria-describedby': `${id}-hint` })}>
        {props.options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </SelectBox>
      {props.hint && (
        <span id={`${id}-hint`} className="field-hint">
          {props.hint}
        </span>
      )}
    </div>
  );
}

/** A labelled multi-line text box (for messages, notes, payloads). */
export function TextArea(props: { label: string; value: string; onChange: (v: string) => void; rows?: number; hint?: string; placeholder?: string }) {
  const id = useId();
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {props.label}
      </label>
      <textarea
        id={id}
        className="textarea"
        rows={props.rows ?? 4}
        dir="auto"
        value={props.value}
        onChange={(e) => props.onChange(e.target.value)}
        {...(props.placeholder && { placeholder: props.placeholder })}
        {...(props.hint && { 'aria-describedby': `${id}-hint` })}
      />
      {props.hint && (
        <span id={`${id}-hint`} className="field-hint">
          {props.hint}
        </span>
      )}
    </div>
  );
}
