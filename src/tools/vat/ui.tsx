import { Check, Choices, NumberInput } from '../../components/controls';
import { CurrencySelect } from '../../components/CurrencySelect';
import { currencyCodes, formatMoney } from '../../lib/currency';
import type { ToolIslandProps } from '../../lib/registry';
import { CalculatorShell } from '../../shells/CalculatorShell';
import type { Messages } from './i18n/en';
import { vat, type Direction } from './logic';

const specs = {
  direction: { kind: 'choice', options: ['add', 'remove'] },
  amount: { kind: 'number', min: -1e15, max: 1e15 },
  rate: { kind: 'number', min: -99.99, max: 1000 },
  currency: { kind: 'choice', options: currencyCodes() },
  round: { kind: 'boolean' },
} as const;
const defaults = { direction: 'add', amount: 100, rate: 20, currency: 'none', round: true };

export default function Vat({ t, ui }: ToolIslandProps<Messages>) {
  return (
    <CalculatorShell
      ui={ui}
      specs={specs}
      defaults={defaults}
      controls={(v, set) => (
        <>
          <Choices
            label={t.direction}
            value={v.direction as Direction}
            onChange={(d) => set('direction', d)}
            options={[
              { value: 'add', label: t.add },
              { value: 'remove', label: t.remove },
            ]}
          />
          <div className="pair">
            <NumberInput label={v.direction === 'add' ? t.net : t.gross} value={v.amount} onChange={(x) => set('amount', x)} locale={ui.tag} formatOptions={{ maximumFractionDigits: 4 }} />
            <NumberInput label={t.rate} hint={t.rateHint} value={v.rate} onChange={(x) => set('rate', x)} suffix="%" minValue={-99.99} maxValue={1000} locale={ui.tag} formatOptions={{ maximumFractionDigits: 4 }} />
          </div>
          <CurrencySelect label={t.currency} noneLabel={t.noCurrency} value={v.currency} onChange={(c) => set('currency', c)} tag={ui.tag} />
          <Check isSelected={v.round} onChange={(b) => set('round', b)}>
            {t.round}
          </Check>
        </>
      )}
      compute={(v) => {
        const r = vat(v.amount, v.rate, v.direction as Direction, v.round);
        if ('error' in r) return { error: t.badRate };
        const money = (n: number) => formatMoney(n, v.currency, ui.tag);
        return [
          { label: t.net, value: money(r.net), primary: v.direction === 'remove' },
          { label: t.tax, value: money(r.tax) },
          { label: t.gross, value: money(r.gross), primary: v.direction === 'add' },
        ];
      }}
      footer={<p className="field-hint step">{t.note}</p>}
    />
  );
}
