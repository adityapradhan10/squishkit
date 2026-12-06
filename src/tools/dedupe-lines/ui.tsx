import { useState } from 'react';
import { Check, Choices } from '../../components/controls';
import { OutputText } from '../../components/OutputText';
import { SendTo } from '../../components/SendTo';
import { formatMessage } from '../../i18n/format';
import type { ToolIslandProps } from '../../lib/registry';
import { TextShell } from '../../shells/TextShell';
import type { Messages } from './i18n/en';
import { dedupeLines, defaultOptions, type DedupeOptions } from './logic';

const EXAMPLE = 'alice@example.com\nbob@example.com\nAlice@example.com\ncarol@example.com\nbob@example.com\n\ndave@example.com\nbob@example.com';

export default function DedupeLines({ t, ui, targets }: ToolIslandProps<Messages>) {
  const [o, setO] = useState<DedupeOptions>(defaultOptions);
  const [showCounts, setShowCounts] = useState(false);
  const set = <K extends keyof DedupeOptions>(k: K, v: DedupeOptions[K]) => setO((prev) => ({ ...prev, [k]: v }));
  return (
    <TextShell
      ui={ui}
      inputs={[{ label: t.input, placeholder: t.placeholder, example: EXAMPLE, accept: 'text/plain,.txt,.csv,.tsv,.log', rows: 10 }]}
      options={
        <>
          <Choices
            label={t.mode}
            value={o.mode}
            onChange={(v) => set('mode', v)}
            options={[
              { value: 'unique', label: t.modeUnique },
              { value: 'once', label: t.modeOnce },
              { value: 'dupes', label: t.modeDupes },
            ]}
          />
          <fieldset className="checks">
            <legend className="field-label">{t.compare}</legend>
            <Check isSelected={o.ignoreCase} onChange={(v) => set('ignoreCase', v)}>
              {t.ignoreCase}
            </Check>
            <Check isSelected={o.trim} onChange={(v) => set('trim', v)}>
              {t.trim}
            </Check>
            <Check isSelected={o.dropEmpty} onChange={(v) => set('dropEmpty', v)}>
              {t.dropEmpty}
            </Check>
            <Check isSelected={showCounts} onChange={setShowCounts}>
              {t.showCounts}
            </Check>
          </fieldset>
          {o.mode === 'unique' && (
            <Choices
              label={t.keep}
              value={o.keep}
              onChange={(v) => set('keep', v)}
              options={[
                { value: 'first', label: t.keepFirst },
                { value: 'last', label: t.keepLast },
              ]}
            />
          )}
          <Choices
            label={t.sort}
            value={o.sort}
            onChange={(v) => set('sort', v)}
            options={[
              { value: 'none', label: t.sortNone },
              { value: 'asc', label: t.sortAsc },
              { value: 'desc', label: t.sortDesc },
              { value: 'count', label: t.sortCount },
            ]}
          />
        </>
      }
    >
      {([input = '']) => {
        if (!input) return <div className="panel empty">{t.empty}</div>;
        const r = dedupeLines(input, o, ui.tag);
        const out = (showCounts ? r.lines.map((l, i) => `${r.counts[i] ?? 1}\t${l}`) : r.lines).join('\n');
        return (
          <>
            <OutputText
              ui={ui}
              value={out}
              label={ui.text.output}
              fileName="lines.txt"
              head={<span data-testid="summary">{formatMessage(ui.tag, t.summary, { total: r.total, kept: r.lines.length, removed: r.removed })}</span>}
            />
            <div className="step notes">
              <SendTo label={ui.sendTo} targets={targets} kind="text" items={() => [{ kind: 'text', text: out }]} />
            </div>
          </>
        );
      }}
    </TextShell>
  );
}
