/**
 * Generator shell: options → generate N → copy one / copy all / download / regenerate.
 * The results fill the main column; the options and the Generate button sit in the panel.
 * The tool supplies the options UI (its own state) and a pure `generate(count)` function.
 */
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Button } from 'react-aria-components';
import { Icon } from '../components/Icon';
import { SendTo, useSendTargets } from '../components/SendTo';
import { NumberInput } from '../components/controls';
import { PanelSection, Workspace } from '../components/Workspace';
import { copyText, saveText } from '../lib/download';
import type { ShellStrings } from '../lib/shell-strings';

export interface GeneratorShellProps {
  ui: ShellStrings;
  /** Settings heading content (tool-owned controls). */
  options: ReactNode;
  /** Called again whenever its identity changes (memoize it on the options) or the user regenerates. */
  generate: (count: number) => string[];
  maxCount: number;
  defaultCount?: number;
  fileName: string;
  /** Accessible label for the results list. */
  resultsLabel?: string;
  /** A line over the results (e.g. the strength of these passwords). */
  summary?: ReactNode;
}

const noopSubscribe = () => () => undefined;

export function GeneratorShell(props: GeneratorShellProps) {
  const targets = useSendTargets();
  const { ui, generate, maxCount } = props;
  const [count, setCount] = useState(props.defaultCount ?? 5);
  const [round, setRound] = useState(0);
  const [copied, setCopied] = useState<{ batch: string[]; which: number | 'all' } | null>(null);
  // Random output is generated only in the browser, so server HTML and hydration always agree.
  const isClient = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const values = useMemo(
    () => (isClient ? generate(Math.min(Math.max(1, Math.round(count)), maxCount)) : []),
    // `round` forces a fresh batch on "Generate".
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [isClient, generate, count, maxCount, round],
  );
  const run = useCallback(() => setRound((r) => r + 1), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        run();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [run]);

  const isCopied = (which: number | 'all') => copied?.batch === values && copied.which === which;
  const copy = async (text: string, which: number | 'all') => {
    if (await copyText(text)) setCopied({ batch: values, which });
  };

  const side = (
    <>
      <div className="ws-scroll">
        <PanelSection id="h-settings" title={ui.file.settings}>
          <div className="form">
            {props.options}
            <NumberInput label={ui.generator.count} value={count} onChange={setCount} minValue={1} maxValue={maxCount} locale={ui.tag} />
          </div>
        </PanelSection>
      </div>
      <div className="ws-act">
        <div className="ws-btns">
          <Button className="btn btn-act ws-run" onPress={run}>
            <Icon name="refresh" />
            <span>{ui.generator.generate}</span>
            <kbd>
              <span data-mod>Ctrl+</span>↵
            </kbd>
          </Button>
        </div>
      </div>
    </>
  );
  const main = (
    <section aria-labelledby="h-results">
      <h2 id="h-results" className="ws-h">
        {ui.generator.results}
      </h2>
      <div className="panel">
        <div className="panel-head">
          <span className="spacer">{props.summary}</span>
          <span className="actions">
            <Button className="btn btn-sm" onPress={() => void copy(values.join('\n'), 'all')}>
              <Icon name={isCopied('all') ? 'check' : 'copy'} />
              <span>{isCopied('all') ? ui.common.copied : ui.generator.copyAll}</span>
            </Button>
            <Button className="btn btn-sm" onPress={() => saveText(values.join('\n') + '\n', props.fileName)}>
              <Icon name="download" />
              <span>{ui.common.download}</span>
            </Button>
          </span>
        </div>
        <ul className="out-list" aria-label={props.resultsLabel ?? ui.generator.results} data-testid="results">
          {values.map((v, i) => (
            <li key={`${i}-${v}`}>
              <code dir="ltr">{v}</code>
              <Button className="btn btn-sm btn-ghost btn-icon" aria-label={`${ui.common.copy} ${v}`} onPress={() => void copy(v, i)}>
                <Icon name={isCopied(i) ? 'check' : 'copy'} />
              </Button>
            </li>
          ))}
        </ul>
      </div>
      {values.length > 0 && (
        <div className="step notes">
          <SendTo label={ui.sendTo} targets={targets} kind="text" items={() => [{ kind: 'text', text: values.join('\n') }]} />
        </div>
      )}
    </section>
  );
  return <Workspace main={main} side={side} sideLabel={ui.file.settings} />;
}
