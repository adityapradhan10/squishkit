import { useId, useSyncExternalStore } from 'react';
import { Button } from 'react-aria-components';
import { hex, parseColor } from '../lib/color';
import { Icon } from './Icon';

interface EyeDropperResult {
  sRGBHex: string;
}
declare global {
  interface Window {
    EyeDropper?: new () => { open: () => Promise<EyeDropperResult> };
  }
}

const noop = () => () => {};

/**
 * A color as text (any CSS color), with the system color picker and, where the browser has one,
 * an eyedropper for any pixel on screen.
 */
export function ColorField(props: { label: string; value: string; onChange: (v: string) => void; pickLabel: string; error?: string | null; hint?: string }) {
  const id = useId();
  const hasDropper = useSyncExternalStore(
    noop,
    () => typeof window.EyeDropper === 'function',
    () => false,
  );
  const parsed = parseColor(props.value);
  const swatch = parsed ? hex(parsed).slice(0, 7) : '#000000';
  const described = [props.hint && `${id}-hint`, props.error && `${id}-err`].filter(Boolean).join(' ');
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {props.label}
      </label>
      <div className="color-field">
        <input
          type="color"
          className="color-well"
          value={swatch}
          aria-label={`${props.label} ${swatch}`}
          onChange={(e) => props.onChange(e.target.value)}
        />
        <input
          id={id}
          className="input"
          dir="ltr"
          spellCheck={false}
          autoComplete="off"
          value={props.value}
          onChange={(e) => props.onChange(e.target.value)}
          aria-invalid={props.error ? true : undefined}
          {...(described && { 'aria-describedby': described })}
        />
        {hasDropper && (
          <Button
            className="btn btn-icon"
            aria-label={props.pickLabel}
            onPress={async () => {
              try {
                const r = await new window.EyeDropper!().open();
                props.onChange(r.sRGBHex);
              } catch {
                // Cancelled with Escape.
              }
            }}
          >
            <Icon name="pipette" />
          </Button>
        )}
      </div>
      {props.hint && (
        <span id={`${id}-hint`} className="field-hint">
          {props.hint}
        </span>
      )}
      {props.error && (
        <span id={`${id}-err`} className="err-msg">
          {props.error}
        </span>
      )}
    </div>
  );
}
