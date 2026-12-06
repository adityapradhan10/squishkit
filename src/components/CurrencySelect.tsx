import { SelectBox } from './controls';
import { useId, useMemo, useSyncExternalStore } from 'react';
import { currencyCodes, currencyName, NO_CURRENCY } from '../lib/currency';

const noop = () => () => {};

/** A native select of ISO 4217 currencies, named in the page language. */
export function CurrencySelect(props: { label: string; noneLabel: string; value: string; onChange: (code: string) => void; tag: string }) {
  const id = useId();
  // Currency lists and names come from the ICU data of whoever renders them, and Node's differs
  // from the browser's, so the server (and the hydration pass) shows only the chosen entry.
  const client = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const options = useMemo(
    () =>
      client
        ? currencyCodes()
            .map((code) => ({ code, name: code === NO_CURRENCY ? props.noneLabel : `${currencyName(code, props.tag)} (${code})` }))
            .sort((a, b) => (a.code === NO_CURRENCY ? -1 : b.code === NO_CURRENCY ? 1 : a.name.localeCompare(b.name, props.tag)))
        : [{ code: props.value, name: props.value === NO_CURRENCY ? props.noneLabel : props.value }],
    [client, props.noneLabel, props.tag, props.value],
  );
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {props.label}
      </label>
      <SelectBox id={id} value={props.value} onChange={(e) => props.onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.code} value={o.code}>
            {o.name}
          </option>
        ))}
      </SelectBox>
    </div>
  );
}
