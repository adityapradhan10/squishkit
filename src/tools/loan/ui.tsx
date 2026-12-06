import { Button } from 'react-aria-components';
import { Choices, NumberInput } from '../../components/controls';
import { CurrencySelect } from '../../components/CurrencySelect';
import { Icon } from '../../components/Icon';
import { formatMessage } from '../../i18n/format';
import { currencyCodes, formatMoney } from '../../lib/currency';
import { formatNumber } from '../../lib/format';
import { saveText } from '../../lib/download';
import type { ToolIslandProps } from '../../lib/registry';
import { CalculatorShell } from '../../shells/CalculatorShell';
import type { Messages } from './i18n/en';
import { amortize, byYear, toCsv } from './logic';

const specs = {
  amount: { kind: 'number', min: 0, max: 1e13 },
  rate: { kind: 'number', min: 0, max: 100 },
  term: { kind: 'number', min: 1, max: 600 },
  unit: { kind: 'choice', options: ['years', 'months'] },
  extra: { kind: 'number', min: 0, max: 1e12 },
  currency: { kind: 'choice', options: currencyCodes() },
} as const;
const defaults = { amount: 250000, rate: 6.5, term: 25, unit: 'years', extra: 0, currency: 'none' };

const months = (term: number, unit: string) => Math.round(unit === 'years' ? term * 12 : term);

export default function Loan({ t, ui }: ToolIslandProps<Messages>) {
  const n2 = { maximumFractionDigits: 2 };
  return (
    <CalculatorShell
      ui={ui}
      specs={specs}
      defaults={defaults}
      controls={(v, set) => (
        <>
          <NumberInput label={t.amount} value={v.amount} onChange={(x) => set('amount', x)} minValue={0} locale={ui.tag} formatOptions={n2} />
          <div className="pair">
            <NumberInput label={t.rate} hint={t.rateHint} value={v.rate} onChange={(x) => set('rate', x)} minValue={0} maxValue={100} suffix="%" locale={ui.tag} formatOptions={{ maximumFractionDigits: 4 }} />
            <NumberInput label={t.term} value={v.term} onChange={(x) => set('term', x)} minValue={1} maxValue={600} locale={ui.tag} formatOptions={{ maximumFractionDigits: 2 }} />
          </div>
          <Choices
            label={t.termIn}
            value={v.unit as 'years' | 'months'}
            onChange={(u) => set('unit', u)}
            options={[
              { value: 'years', label: t.years },
              { value: 'months', label: t.months },
            ]}
          />
          <NumberInput label={t.extra} hint={t.extraHint} value={v.extra} onChange={(x) => set('extra', x)} minValue={0} locale={ui.tag} formatOptions={n2} />
          <CurrencySelect label={t.currency} noneLabel={t.noCurrency} value={v.currency} onChange={(c) => set('currency', c)} tag={ui.tag} />
        </>
      )}
      compute={(v) => {
        const r = amortize({ principal: v.amount, ratePercent: v.rate, months: months(v.term, v.unit), extra: v.extra });
        if ('error' in r) return { error: t.errors[r.error] };
        const money = (x: number) => formatMoney(x, v.currency, ui.tag);
        const count = r.periods.length;
        const rows = [
          { label: t.payment, value: money(r.payment), primary: true },
          { label: t.totalInterest, value: money(r.totalInterest) },
          { label: t.totalPaid, value: money(r.totalPaid) },
          { label: t.payments, value: formatMessage(ui.tag, t.paymentsValue, { count, years: Math.floor(count / 12), months: count % 12 }) },
        ];
        if (v.extra > 0) rows.push({ label: t.saved, value: money(r.interestSaved) });
        return rows;
      }}
      footer={<p className="field-hint step">{t.note}</p>}
      details={(v) => {
        const r = amortize({ principal: v.amount, ratePercent: v.rate, months: months(v.term, v.unit), extra: v.extra });
        if ('error' in r) return null;
        const money = (x: number) => formatMoney(x, v.currency, ui.tag);
        return (
          <section className="doc step" aria-labelledby="h-schedule">
            <div className="step-h split">
              <h2 id="h-schedule">{t.schedule}</h2>
              <Button className="btn btn-sm" onPress={() => saveText(toCsv(r.periods, [t.csv.n, t.csv.payment, t.csv.interest, t.csv.principal, t.csv.balance]), 'loan-schedule.csv', 'text/csv;charset=utf-8')}>
                <Icon name="download" />
                <span>{t.downloadCsv}</span>
              </Button>
            </div>
            <div className="panel table-scroll">
              <table className="data-table" data-testid="schedule">
                <thead>
                  <tr>
                    <th scope="col">{t.year}</th>
                    <th scope="col">{t.csv.principal}</th>
                    <th scope="col">{t.csv.interest}</th>
                    <th scope="col">{t.csv.balance}</th>
                  </tr>
                </thead>
                <tbody>
                  {byYear(r.periods).map((y) => (
                    <tr key={y.year}>
                      <th scope="row">{formatNumber(y.year, ui.tag)}</th>
                      <td>{money(y.principal)}</td>
                      <td>{money(y.interest)}</td>
                      <td>{money(y.balance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      }}
    />
  );
}
