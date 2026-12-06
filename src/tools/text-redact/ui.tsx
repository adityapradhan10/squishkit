import { useState } from 'react';
import { Check, Choices, TextInput } from '../../components/controls';
import { OutputText } from '../../components/OutputText';
import { SendTo } from '../../components/SendTo';
import { formatMessage } from '../../i18n/format';
import type { ToolIslandProps } from '../../lib/registry';
import { TextShell } from '../../shells/TextShell';
import type { Messages } from './i18n/en';
import { kinds, redact, type RedactKind, type Style } from './logic';

const EXAMPLE = `Hi, I'm Ada Lovelace (ada@example.com, +44 20 7946 0958).
Please refund card 4111 1111 1111 1111 to IBAN GB82 WEST 1234 5698 7654 32.
My server is 192.168.1.20 and my profile is https://example.com/ada.`;

const auto = kinds.filter((k) => k !== 'custom');

export default function TextRedact({ t, ui, targets }: ToolIslandProps<Messages>) {
  const [on, setOn] = useState<Record<RedactKind, boolean>>(() => Object.fromEntries(kinds.map((k) => [k, true])) as Record<RedactKind, boolean>);
  const [terms, setTerms] = useState('');
  const [style, setStyle] = useState<Style>('label');
  return (
    <TextShell
      ui={ui}
      inputs={[{ label: t.input, placeholder: t.placeholder, example: EXAMPLE, accept: 'text/*,.txt,.md,.csv,.json,.log', rows: 10 }]}
      options={
        <>
          <fieldset className="checks">
            <legend className="field-label">{t.hide}</legend>
            {auto.map((k) => (
              <Check key={k} isSelected={on[k]} onChange={(v) => setOn((o) => ({ ...o, [k]: v }))}>
                {t.kinds[k]}
              </Check>
            ))}
          </fieldset>
          <TextInput label={t.terms} hint={t.termsHint} value={terms} onChange={setTerms} dir="auto" />
          <Choices
            label={t.style}
            value={style}
            onChange={setStyle}
            options={[
              { value: 'label', label: t.styleLabel },
              { value: 'blocks', label: t.styleBlocks },
              { value: 'stars', label: t.styleStars },
            ]}
          />
        </>
      }
    >
      {([input = '']) => {
        if (!input) return <div className="panel empty">{t.empty}</div>;
        const r = redact(input, { kinds: on, terms, style });
        const counts = (Object.entries(r.counts) as [RedactKind, number][]).map(([k, n]) => `${t.kinds[k]}: ${new Intl.NumberFormat(ui.tag).format(n)}`);
        return (
          <>
            <OutputText
              ui={ui}
              value={r.text}
              label={ui.text.output}
              fileName="redacted.txt"
              head={<span data-testid="total">{formatMessage(ui.tag, t.total, { count: Object.values(r.counts).reduce((a, b) => a + b, 0) })}</span>}
              foot={
                <>
                  {counts.length > 0 && (
                    <ul className="change-list" data-testid="counts">
                      {counts.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  )}
                  <p className="field-hint">{t.check}</p>
                </>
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
