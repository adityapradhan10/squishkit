import { useState } from 'react';
import { Check, Choices, NumberInput, TextInput } from '../../components/controls';
import { CopyList, type CopyRow } from '../../components/CopyList';
import { formatMessage } from '../../i18n/format';
import type { ToolIslandProps } from '../../lib/registry';
import type { Messages } from './i18n/en';
import { formatInBase, parseNumber, twosComplement } from './logic';

type From = 'auto' | '2' | '8' | '10' | '16' | 'other';

export default function NumberBase({ t, ui }: ToolIslandProps<Messages>) {
  const [input, setInput] = useState('255');
  const [from, setFrom] = useState<From>('auto');
  const [otherFrom, setOtherFrom] = useState(36);
  const [extra, setExtra] = useState(36);
  const [group, setGroup] = useState(false);

  const base = from === 'auto' ? 'auto' : from === 'other' ? otherFrom : Number(from);
  const r = parseNumber(input, base);
  const error = r.ok
    ? null
    : r.error === 'empty'
      ? null
      : r.error === 'digit'
        ? formatMessage(ui.tag, t.badDigit, { position: (r.at ?? 0) + 1 })
        : t.badBase;

  const rows: CopyRow[] = [];
  if (r.ok) {
    const fixed = [
      ['2', t.binary],
      ['8', t.octal],
      ['10', t.decimal],
      ['16', t.hex],
    ] as const;
    for (const [b, label] of fixed) rows.push({ key: `b${b}`, label, value: formatInBase(r.value, Number(b), group), code: true });
    if (![2, 8, 10, 16].includes(extra))
      rows.push({
        key: 'extra',
        label: formatMessage(ui.tag, t.baseN, { n: extra }),
        value: formatInBase(r.value, extra, group),
        code: true,
      });
    const tc = twosComplement(r.value);
    if (tc) {
      rows.push({ key: 'tc2', label: formatMessage(ui.tag, t.twos, { bits: tc.bits, base: t.binary }), value: tc.binary, code: true });
      rows.push({ key: 'tc16', label: formatMessage(ui.tag, t.twos, { bits: tc.bits, base: t.hex }), value: tc.hex, code: true });
    }
  }

  return (
    <div className="ws ws-solo">
      <div className="ws-main io">
        <section aria-labelledby="h-in">
          <h2 id="h-in" className="sr-only">
            {ui.text.input}
          </h2>
          <div className="form">
            <TextInput label={t.number} value={input} onChange={setInput} error={error} dir="ltr" />
            <Choices
              label={t.from}
              value={from}
              onChange={setFrom}
              options={[
                { value: 'auto', label: t.auto },
                { value: '2', label: t.binary },
                { value: '8', label: t.octal },
                { value: '10', label: t.decimal },
                { value: '16', label: t.hex },
                { value: 'other', label: t.other },
              ]}
            />
            {from === 'other' && (
              <NumberInput label={t.fromBase} value={otherFrom} onChange={setOtherFrom} minValue={2} maxValue={36} locale={ui.tag} />
            )}
            <NumberInput label={t.alsoBase} value={extra} onChange={setExtra} minValue={2} maxValue={36} locale={ui.tag} />
            <Check isSelected={group} onChange={setGroup}>
              {t.group}
            </Check>
          </div>
        </section>
        <section aria-labelledby="h-out">
          <h2 id="h-out" className="ws-h">
            {ui.calculator.result}
          </h2>
          <div className="panel" aria-live="polite">
            {r.ok ? <CopyList ui={ui} rows={rows} label={ui.calculator.result} /> : <p className="empty">{t.empty}</p>}
          </div>
          <p className="field-hint step">{t.note}</p>
        </section>
      </div>
    </div>
  );
}
