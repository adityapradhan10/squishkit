import { useSyncExternalStore } from 'react';
import { Button } from 'react-aria-components';
import { Check, Choices, DateInput, NumberInput } from '../../components/controls';
import { formatList, formatNumber } from '../../lib/format';
import type { ToolIslandProps } from '../../lib/registry';
import { CalculatorShell, type ResultRow } from '../../shells/CalculatorShell';
import type { Messages } from './i18n/en';
import { addTo, difference, longDate, parseIso, toIso, weekday, type Unit } from './logic';
import './styles.css';

const units = ['days', 'weeks', 'months', 'years'] as const;
const specs = {
  mode: { kind: 'choice', options: ['diff', 'add'] },
  start: { kind: 'date' },
  end: { kind: 'date' },
  includeEnd: { kind: 'boolean' },
  amount: { kind: 'number', min: -1e6, max: 1e6 },
  unit: { kind: 'choice', options: units },
  op: { kind: 'choice', options: ['add', 'subtract'] },
} as const;
// Empty dates mean "today", so a link without dates stays useful on any day.
const defaults = { mode: 'diff', start: '', end: '', includeEnd: false, amount: 30, unit: 'days', op: 'add' };

const noop = () => () => {};
const localToday = () => {
  const d = new Date();
  return toIso({ y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() });
};

export default function DateDiff({ t, ui }: ToolIslandProps<Messages>) {
  // The server doesn't know the visitor's "today", so it renders none and the client fills it in.
  const today = useSyncExternalStore(noop, localToday, () => '');
  const unit = (n: number, u: 'year' | 'month' | 'week' | 'day') => formatNumber(n, ui.tag, { style: 'unit', unit: u, unitDisplay: 'long' });
  const parts = (list: [number, 'year' | 'month' | 'week' | 'day'][]) => {
    const kept = list.filter(([n]) => n !== 0);
    return kept.length ? formatList(kept.map(([n, u]) => unit(n, u)), ui.tag, 'unit') : unit(0, 'day');
  };

  return (
    <CalculatorShell
      ui={ui}
      specs={specs}
      defaults={defaults}
      controls={(v, set) => {
        const dateField = (key: 'start' | 'end', label: string) => (
          <div className="field-row">
            <DateInput label={label} value={v[key] || today} onChange={(x) => set(key, x === today ? '' : x)} />
            <Button className="btn btn-sm" isDisabled={v[key] === ''} onPress={() => set(key, '')}>
              {t.today}
            </Button>
          </div>
        );
        return (
          <>
            <Choices
              label={t.question}
              value={v.mode as 'diff' | 'add'}
              onChange={(m) => set('mode', m)}
              options={[
                { value: 'diff', label: t.modes.diff },
                { value: 'add', label: t.modes.add },
              ]}
            />
            {dateField('start', v.mode === 'diff' ? t.from : t.date)}
            {v.mode === 'diff' ? (
              <>
                {dateField('end', t.to)}
                <Check isSelected={v.includeEnd} onChange={(x) => set('includeEnd', x)}>
                  {t.includeEnd}
                </Check>
              </>
            ) : (
              <>
                <Choices
                  label={t.operation}
                  value={v.op as 'add' | 'subtract'}
                  onChange={(o) => set('op', o)}
                  options={[
                    { value: 'add', label: t.add },
                    { value: 'subtract', label: t.subtract },
                  ]}
                />
                <NumberInput label={t.amount} value={v.amount} onChange={(x) => set('amount', x)} minValue={0} maxValue={1e6} locale={ui.tag} formatOptions={{ maximumFractionDigits: 0 }} />
                <Choices label={t.unit} value={v.unit as Unit} onChange={(u) => set('unit', u)} options={units.map((u) => ({ value: u, label: t.units[u] }))} />
              </>
            )}
          </>
        );
      }}
      compute={(v): ResultRow[] | { error: string } => {
        const start = parseIso(v.start || today);
        if (!start) return [{ label: t.waiting, value: '…', primary: true }];
        if (v.mode === 'add') {
          const r = addTo(start, v.op === 'subtract' ? -v.amount : v.amount, v.unit as Unit);
          if (!r) return { error: t.outOfRange };
          const span = difference(start, r);
          return [
            { label: t.result, value: longDate(r, ui.tag), primary: true },
            { label: t.iso, value: toIso(r) },
            { label: t.daysAway, value: unit(span.totalDays * span.sign, 'day') },
          ];
        }
        const end = parseIso(v.end || today);
        if (!end) return [{ label: t.waiting, value: '…', primary: true }];
        const r = difference(start, end, v.includeEnd);
        return [
          { label: r.sign < 0 ? t.betweenBackwards : t.between, value: parts([[r.years, 'year'], [r.months, 'month'], [r.days, 'day']]), primary: true },
          { label: t.totalDays, value: unit(r.totalDays, 'day') },
          { label: t.inWeeks, value: parts([[r.weeks, 'week'], [r.weekDays, 'day']]) },
          { label: t.businessDays, value: unit(r.businessDays, 'day') },
          { label: t.startDay, value: weekday(start, ui.tag) },
          { label: t.endDay, value: weekday(end, ui.tag) },
        ];
      }}
      footer={<p className="field-hint step">{t.note}</p>}
    />
  );
}
