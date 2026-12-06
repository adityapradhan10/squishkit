import { Choices, NumberInput } from '../../components/controls';
import { CurrencySelect } from '../../components/CurrencySelect';
import { currencyCodes, formatMoney } from '../../lib/currency';
import { formatNumber } from '../../lib/format';
import type { ToolIslandProps } from '../../lib/registry';
import { CalculatorShell } from '../../shells/CalculatorShell';
import type { Messages } from './i18n/en';
import { margin, modes, type Mode } from './logic';

const specs = {
  mode: { kind: 'choice', options: modes },
  cost: { kind: 'number', min: 0, max: 1e15 },
  value: { kind: 'number', min: -1e15, max: 1e15 },
  currency: { kind: 'choice', options: currencyCodes() },
} as const;
const defaults = { mode: 'price', cost: 75, value: 100, currency: 'none' };

export default function Margin({ t, ui }: ToolIslandProps<Messages>) {
  const pct = (f: number) => (Number.isFinite(f) ? formatNumber(f, ui.tag, { style: 'percent', maximumFractionDigits: 2 }) : '—');
  return (
    <CalculatorShell
      ui={ui}
      specs={specs}
      defaults={defaults}
      controls={(v, set) => {
        const mode = v.mode as Mode;
        return (
          <>
            <Choices label={t.know} value={mode} onChange={(m) => set('mode', m)} options={modes.map((m) => ({ value: m, label: t.modes[m] }))} />
            <div className="pair">
              <NumberInput label={t.cost} value={v.cost} onChange={(x) => set('cost', x)} minValue={0} locale={ui.tag} formatOptions={{ maximumFractionDigits: 4 }} />
              <NumberInput label={t.valueLabel[mode]} value={v.value} onChange={(x) => set('value', x)} locale={ui.tag} formatOptions={{ maximumFractionDigits: 4 }} {...(mode !== 'price' && { suffix: '%' })} />
            </div>
            <CurrencySelect label={t.currency} noneLabel={t.noCurrency} value={v.currency} onChange={(c) => set('currency', c)} tag={ui.tag} />
          </>
        );
      }}
      compute={(v) => {
        const r = margin(v.mode as Mode, v.cost, v.value);
        if ('error' in r) return { error: t.errors[r.error] };
        const money = (n: number) => formatMoney(n, v.currency, ui.tag);
        return [
          { label: t.price, value: money(r.price), primary: v.mode !== 'price' },
          { label: t.profit, value: money(r.profit) },
          { label: t.margin, value: pct(r.margin), primary: v.mode === 'price' },
          { label: t.markup, value: pct(r.markup) },
        ];
      }}
      footer={<p className="field-hint step">{t.note}</p>}
    />
  );
}
