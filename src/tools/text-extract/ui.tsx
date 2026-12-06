import { useState } from 'react';
import { Check, Choices } from '../../components/controls';
import { OutputText } from '../../components/OutputText';
import { SendTo } from '../../components/SendTo';
import { formatMessage } from '../../i18n/format';
import type { ToolIslandProps } from '../../lib/registry';
import { TextShell } from '../../shells/TextShell';
import type { Messages } from './i18n/en';
import { extract, finish, kinds, type ExtractKind } from './logic';

const EXAMPLE = `Hi team! Questions go to support@example.com, press to press@example.org.
Docs: https://example.com/docs (see the FAQ). Call +44 20 7946 0958 or (555) 010-9999.
Launch on 2025-03-01 with #launch #opensource — thanks @grace and @ada.lovelace! Budget: 12,500.`;

export default function TextExtract({ t, ui, targets }: ToolIslandProps<Messages>) {
  const [kind, setKind] = useState<ExtractKind>('emails');
  const [unique, setUnique] = useState(true);
  const [sort, setSort] = useState(false);
  return (
    <TextShell
      ui={ui}
      inputs={[{ label: t.input, placeholder: t.placeholder, example: EXAMPLE, accept: 'text/*,.txt,.md,.csv,.json,.html,.log', rows: 10 }]}
      options={
        <fieldset className="checks">
          <legend className="sr-only">{t.options}</legend>
          <Check isSelected={unique} onChange={setUnique}>
            {t.unique}
          </Check>
          <Check isSelected={sort} onChange={setSort}>
            {t.sort}
          </Check>
        </fieldset>
      }
    >
      {([input = '']) => {
        const all = Object.fromEntries(kinds.map((k) => [k, finish(extract(input, k), { unique, sort }, ui.tag)])) as Record<ExtractKind, string[]>;
        const items = all[kind];
        return (
          <>
            <div className="doc step">
              <Choices
                label={t.find}
                value={kind}
                onChange={setKind}
                options={kinds.map((k) => ({ value: k, label: `${t.kinds[k]} · ${new Intl.NumberFormat(ui.tag).format(all[k].length)}` }))}
              />
            </div>
            {!input ? (
              <div className="panel empty">{t.empty}</div>
            ) : (
              <>
                <OutputText
                  ui={ui}
                  value={items.join('\n')}
                  label={t.kinds[kind]}
                  fileName={`${kind}.txt`}
                  head={<span data-testid="found">{formatMessage(ui.tag, t.found, { count: items.length })}</span>}
                />
                <div className="step notes">
                  <SendTo label={ui.sendTo} targets={targets} kind="text" items={() => [{ kind: 'text', text: items.join('\n') }]} />
                </div>
              </>
            )}
          </>
        );
      }}
    </TextShell>
  );
}
