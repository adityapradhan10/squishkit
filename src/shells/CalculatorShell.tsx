/**
 * Calculator shell: inputs → live result → copy a link to this calculation.
 * The inputs fill the main column; the result stays in view in the panel beside them.
 * The tool supplies field specs, defaults, the controls (given values and a setter) and a pure
 * `compute` that returns labelled result rows. State lives in the URL query (see
 * calculator-state.ts), read on the client after hydration so server HTML stays the same.
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Button } from 'react-aria-components';
import { Icon } from '../components/Icon';
import { PanelSection, Workspace } from '../components/Workspace';
import { copyText } from '../lib/download';
import { readQuery, writeQuery, type Specs, type Values } from './calculator-state';
import type { ShellStrings } from '../lib/shell-strings';

export interface ResultRow {
  readonly label: string;
  readonly value: string;
  /** The main answer is shown large. */
  readonly primary?: boolean;
}

export interface CalculatorShellProps<S extends Specs> {
  ui: ShellStrings;
  specs: S;
  defaults: Values<S>;
  controls: (values: Values<S>, set: <K extends keyof S>(key: K, value: Values<S>[K]) => void) => ReactNode;
  compute: (values: Values<S>) => readonly ResultRow[] | { error: string };
  /** Notes under the result (assumptions, formulas). */
  footer?: ReactNode;
  /** Extra output for the current values, under the result (a schedule, a chart…). */
  details?: (values: Values<S>) => ReactNode;
}

export function CalculatorShell<S extends Specs>(props: CalculatorShellProps<S>) {
  const { ui, specs, defaults } = props;
  const [values, setValues] = useState<Values<S>>(defaults);
  const [loaded, setLoaded] = useState(false);
  const [copied, setCopied] = useState(false);

  // Read the link's values once on the client (after hydration).
  useEffect(() => {
    const fromUrl = readQuery(specs, defaults, location.search);
    queueMicrotask(() => {
      setValues(fromUrl);
      setLoaded(true);
    });
  }, [specs, defaults]);

  // Keep the URL in step without adding history entries.
  useEffect(() => {
    if (!loaded) return;
    const q = writeQuery(specs, defaults, values);
    history.replaceState(history.state, '', `${location.pathname}${q}${location.hash}`);
  }, [loaded, specs, defaults, values]);

  const set = <K extends keyof S>(key: K, value: Values<S>[K]) => {
    setCopied(false);
    setValues((v) => ({ ...v, [key]: value }));
  };
  const result = useMemo(() => props.compute(values), [props, values]);

  const main = (
    <>
      <section aria-labelledby="h-calc">
        <h2 id="h-calc" className="sr-only">
          {ui.file.settings}
        </h2>
        <div className="form">{props.controls(values, set)}</div>
      </section>
      {props.details?.(values)}
    </>
  );
  const side = (
    <div className="ws-scroll">
      <PanelSection id="h-result" title={ui.calculator.result}>
        <div aria-live="polite">
          {'error' in result ? (
            <p className="err-msg" role="alert">
              {result.error}
            </p>
          ) : (
            <table className="kv-table kv-panel">
              <tbody>
                {result.map((r) => (
                  <tr key={r.label} className={r.primary ? 'is-primary' : undefined}>
                    <th scope="row">{r.label}</th>
                    <td>
                      <bdi className="num-out">{r.value}</bdi>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <div className="actions step">
          <Button
            className="btn btn-sm"
            onPress={async () => {
              if (await copyText(location.href)) setCopied(true);
            }}
          >
            <Icon name={copied ? 'check' : 'copy'} />
            <span>{copied ? ui.common.copied : ui.calculator.copyLink}</span>
          </Button>
        </div>
        {props.footer}
      </PanelSection>
    </div>
  );
  return <Workspace main={main} side={side} sideLabel={ui.calculator.result} />;
}
