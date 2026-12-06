import { Button } from 'react-aria-components';
import { CopyList } from '../../components/CopyList';
import { Icon } from '../../components/Icon';
import { NumberInput, Select } from '../../components/controls';
import { formatMessage } from '../../i18n/format';
import { formatNumber } from '../../lib/format';
import type { ToolIslandProps } from '../../lib/registry';
import { CalculatorShell } from '../../shells/CalculatorShell';
import type { Messages } from './i18n/en';
import { allUnitIds, convert, familyIds, resolvePair, unit, unitsOf, type Family } from './logic';
import './styles.css';

const specs = {
  kind: { kind: 'choice', options: familyIds },
  value: { kind: 'number', min: -1e15, max: 1e15 },
  from: { kind: 'choice', options: allUnitIds },
  to: { kind: 'choice', options: allUnitIds },
} as const;
const defaults = { kind: 'length', value: 1, from: 'kilometer', to: 'mile' };
const inputFormat = { maximumFractionDigits: 10 };

export default function UnitConvert({ t, ui }: ToolIslandProps<Messages>) {
  /** Plain digits for everyday sizes, scientific notation for the very large and very small. */
  const num = (v: number) => {
    const a = Math.abs(v);
    const sci = a !== 0 && (a >= 1e15 || a < 1e-6);
    return formatNumber(v, ui.tag, sci ? { notation: 'scientific', maximumSignificantDigits: 10 } : { maximumSignificantDigits: 12 });
  };
  const symbol = (id: string) => unit(id)?.symbol ?? '';
  const name = (id: string) => t.units[id as keyof Messages['units']];
  const withUnit = (v: number, id: string) => `${num(v)} ${symbol(id)}`;
  /** For labels in running text: keeps "37 °C" in order inside right-to-left pages (never copied). */
  const isolate = (s: string) => `\u2068${s}\u2069`;
  const options = (f: Family) => unitsOf(f).map((u) => ({ value: u.id, label: formatMessage(ui.tag, t.unitLabel, { name: name(u.id), symbol: u.symbol }) }));

  return (
    <CalculatorShell
      ui={ui}
      specs={specs}
      defaults={defaults}
      controls={(v, set) => {
        const kind = v.kind as Family;
        const [from, to] = resolvePair(kind, v.from, v.to);
        return (
          <>
            <div className="pair">
              <Select
                label={t.kind}
                value={kind}
                onChange={(k) => {
                  const [f, tt] = resolvePair(k, '', '');
                  set('kind', k);
                  set('from', f);
                  set('to', tt);
                }}
                options={familyIds.map((f) => ({ value: f, label: t.kinds[f] }))}
              />
              <NumberInput label={t.value} value={v.value} onChange={(x) => set('value', x)} locale={ui.tag} formatOptions={inputFormat} />
            </div>
            <div className="convert-row">
              <Select label={t.from} value={from} onChange={(x) => set('from', x)} options={options(kind)} />
              <Button
                className="btn btn-icon"
                aria-label={t.swap}
                onPress={() => {
                  set('from', to);
                  set('to', from);
                }}
              >
                <Icon name="swap" />
              </Button>
              <Select label={t.to} value={to} onChange={(x) => set('to', x)} options={options(kind)} />
            </div>
          </>
        );
      }}
      compute={(v) => {
        const [from, to] = resolvePair(v.kind as Family, v.from, v.to);
        const r = convert(v.value, from, to);
        if (typeof r !== 'number') return { error: t.errors[r.error] };
        const rows = [{ label: isolate(withUnit(v.value, from)), value: withUnit(r, to), primary: true }];
        const a = unit(from);
        const b = unit(to);
        // "1 X equals…" only makes sense for units that scale linearly.
        if (a && b && 'factor' in a && 'factor' in b) {
          const one = convert(1, from, to);
          if (typeof one === 'number') rows.push({ label: formatMessage(ui.tag, t.exactly, { from: isolate(symbol(from)) }), value: withUnit(one, to), primary: false });
        }
        return rows;
      }}
      details={(v) => {
        const kind = v.kind as Family;
        const [from] = resolvePair(kind, v.from, v.to);
        const rows = unitsOf(kind).flatMap((u) => {
          const r = convert(v.value, from, u.id);
          return typeof r === 'number' ? [{ key: u.id, label: name(u.id), value: withUnit(r, u.id) }] : [];
        });
        return (
          <section className="doc step" aria-labelledby="h-all">
            <h2 id="h-all" className="step-h">
              {t.allUnits}
            </h2>
            <p className="field-hint">{t.notes[kind]}</p>
            {rows.length > 0 && <CopyList ui={ui} rows={rows} label={t.allUnits} />}
          </section>
        );
      }}
    />
  );
}
