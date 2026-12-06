import { useState } from 'react';
import { Check, Choices } from '../../components/controls';
import { OutputText } from '../../components/OutputText';
import { SendTo } from '../../components/SendTo';
import { formatMessage } from '../../i18n/format';
import type { ToolIslandProps } from '../../lib/registry';
import { TextShell } from '../../shells/TextShell';
import type { Messages } from './i18n/en';
import { cleanText, defaultOptions, type CleanOptions, type Rule } from './logic';

const EXAMPLE = '  “Smart quotes” and  double  spaces…\u00A0and a hidden\u200Bspace.  \r\n\r\n\r\n\r\nThis line was\r\nhard-wrapped by an e-mail app.  ';
const toggles = ['lineEndings', 'invisible', 'spaces', 'trimLines', 'collapseSpaces', 'quotes', 'accents', 'joinLines'] as const;

export default function TextClean({ t, ui, targets }: ToolIslandProps<Messages>) {
  const [o, setO] = useState<CleanOptions>(defaultOptions);
  const set = <K extends keyof CleanOptions>(k: K, v: CleanOptions[K]) => setO((prev) => ({ ...prev, [k]: v }));
  return (
    <TextShell
      ui={ui}
      inputs={[{ label: t.input, placeholder: t.placeholder, example: EXAMPLE, accept: 'text/plain,.txt,.md,.csv', rows: 10 }]}
      options={
        <>
          <fieldset className="checks">
            <legend className="field-label">{t.fix}</legend>
            {toggles.map((k) => (
              <Check key={k} isSelected={o[k]} onChange={(v) => set(k, v)}>
                {t.rules[k]}
              </Check>
            ))}
          </fieldset>
          <Choices
            label={t.blankLines}
            value={o.blankLines}
            onChange={(v) => set('blankLines', v)}
            options={[
              { value: 'keep', label: t.blankKeep },
              { value: 'collapse', label: t.blankCollapse },
              { value: 'remove', label: t.blankRemove },
            ]}
          />
        </>
      }
    >
      {([input = '']) => {
        if (!input) return <div className="panel empty">{t.empty}</div>;
        const r = cleanText(input, o);
        const changes = (Object.entries(r.counts) as [Rule, number][]).map(([rule, count]) => formatMessage(ui.tag, t.changed[rule], { count }));
        return (
          <>
            <OutputText
              ui={ui}
              value={r.text}
              label={ui.text.output}
              fileName="clean.txt"
              head={changes.length ? null : t.nothing}
              foot={
                changes.length > 0 && (
                  <ul className="change-list" aria-label={t.changes} data-testid="changes">
                    {changes.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                )
              }
            />
            <div className="step notes">
              <SendTo label={ui.sendTo} targets={targets} kind="text" items={() => [{ kind: 'text', text: r.text }]} />
            </div>
          </>
        );
      }}
    </TextShell>
  );
}
