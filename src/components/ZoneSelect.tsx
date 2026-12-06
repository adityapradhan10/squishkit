import { SelectBox } from './controls';
import { useId, useMemo, useSyncExternalStore } from 'react';
import { listZones } from '../lib/time';

const noop = () => () => {};

/** A native select of IANA time zones. The list comes from the browser's own Intl data. */
export function ZoneSelect(props: { label: string; value: string; onChange: (zone: string) => void }) {
  const id = useId();
  // Node and the browser know different zone lists, so the server renders only the chosen one.
  const client = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const zones = useMemo(() => (client ? listZones() : []), [client]);
  const shown = zones.includes(props.value) ? zones : [props.value, ...zones];
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>
        {props.label}
      </label>
      <SelectBox id={id} value={props.value} onChange={(e) => props.onChange(e.target.value)}>
        {shown.map((z) => (
          <option key={z} value={z}>
            {z.replace(/_/g, ' ')}
          </option>
        ))}
      </SelectBox>
    </div>
  );
}
