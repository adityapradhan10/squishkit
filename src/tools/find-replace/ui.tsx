import { useCallback, useMemo, useState } from 'react';
import { Button } from 'react-aria-components';
import { Check, TextInput } from '../../components/controls';
import { Icon } from '../../components/Icon';
import { OutputText } from '../../components/OutputText';
import { SendTo } from '../../components/SendTo';
import { formatMessage } from '../../i18n/format';
import type { SendTarget, ToolIslandProps } from '../../lib/registry';
import { useWorkerTask } from '../../lib/use-worker-task';
import { createClient } from '../../lib/worker-rpc';
import { TextShell } from '../../shells/TextShell';
import type { ShellStrings } from '../../lib/shell-strings';
import type { Messages } from './i18n/en';
import { emptyRule, type Rule } from './logic';
import type { api } from './worker';
import './styles.css';

const worker = createClient<typeof api>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));
const MAX_RULES = 20;

export default function FindReplace({ t, ui, targets }: ToolIslandProps<Messages>) {
  const [rules, setRules] = useState<Rule[]>([emptyRule]);
  const update = (i: number, patch: Partial<Rule>) => setRules((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  return (
    <TextShell
      ui={ui}
      inputs={[{ label: t.input, placeholder: t.placeholder, accept: 'text/*,.txt,.md,.csv,.json,.log', rows: 10 }]}
      options={
        <>
          <ol className="rules" aria-label={t.rules}>
            {rules.map((r, i) => (
              <li key={i} className="rule">
                <div className="rule-fields">
                  <TextInput label={rules.length > 1 ? formatMessage(ui.tag, t.findN, { n: i + 1 }) : t.find} value={r.find} onChange={(v) => update(i, { find: v })} dir="auto" />
                  <TextInput label={t.replace} value={r.replace} onChange={(v) => update(i, { replace: v })} dir="auto" {...(r.regex && { hint: t.replaceHint })} />
                </div>
                <div className="rule-checks">
                  <Check isSelected={r.matchCase} onChange={(v) => update(i, { matchCase: v })}>
                    {t.matchCase}
                  </Check>
                  <Check isSelected={r.wholeWord} onChange={(v) => update(i, { wholeWord: v })}>
                    {t.wholeWord}
                  </Check>
                  <Check isSelected={r.regex} onChange={(v) => update(i, { regex: v })}>
                    {t.regex}
                  </Check>
                  {rules.length > 1 && (
                    <Button className="btn btn-sm btn-ghost" onPress={() => setRules((rs) => rs.filter((_, j) => j !== i))}>
                      <Icon name="x" />
                      <span>{formatMessage(ui.tag, t.removeRule, { n: i + 1 })}</span>
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ol>
          {rules.length < MAX_RULES && (
            <div className="actions">
              <Button className="btn btn-sm" onPress={() => setRules((rs) => [...rs, emptyRule])}>
                <Icon name="plus" />
                <span>{t.addRule}</span>
              </Button>
            </div>
          )}
        </>
      }
    >
      {([input = '']) => <Result input={input} rules={rules} t={t} ui={ui} targets={targets} />}
    </TextShell>
  );
}

function Result({ input, rules, t, ui, targets }: { input: string; rules: Rule[]; t: Messages; ui: ShellStrings; targets: readonly SendTarget[] }) {
  const args = useMemo(() => (input ? { text: input, rules } : null), [input, rules]);
  const run = useCallback((a: { text: string; rules: Rule[] }, signal: AbortSignal) => worker.call('run', a, { signal }), []);
  const task = useWorkerTask(run, args);
  if (!input) return <div className="panel empty">{t.empty}</div>;
  if (task.status === 'timedOut')
    return (
      <div className="panel">
        <p className="err-msg pad" role="alert">
          {t.timeout}
        </p>
      </div>
    );
  if (task.status === 'error')
    return (
      <div className="panel">
        <p className="err-msg pad" role="alert">
          {task.error.message}
        </p>
      </div>
    );
  const result = task.status === 'done' ? task.result : task.status === 'pending' ? task.last : null;
  if (!result) return <div className="panel empty">{ui.file.working}</div>;
  const active = result.results.map((r, i) => ({ r, i })).filter(({ i }) => rules[i]?.find);
  return (
    <>
      <OutputText
        ui={ui}
        value={result.text}
        label={ui.text.output}
        fileName="replaced.txt"
        foot={
          active.length > 0 && (
            <ul className="change-list" aria-live="polite" data-testid="counts">
              {active.map(({ r, i }) => (
                <li key={i} className={'error' in r ? 'status-err' : undefined}>
                  {rules.length > 1 && `${formatMessage(ui.tag, t.findN, { n: i + 1 })}: `}
                  {'error' in r ? formatMessage(ui.tag, t.badPattern, { message: r.error }) : formatMessage(ui.tag, t.count, { count: r.count })}
                </li>
              ))}
            </ul>
          )
        }
      />
      <div className="step notes">
        <SendTo label={ui.sendTo} targets={targets} kind="text" items={() => [{ kind: 'text', text: result.text }]} />
      </div>
    </>
  );
}
