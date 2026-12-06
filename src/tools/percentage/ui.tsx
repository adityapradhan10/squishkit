import { Choices, NumberInput } from '../../components/controls';
import { formatMessage } from '../../i18n/format';
import { formatNumber } from '../../lib/format';
import type { ToolIslandProps } from '../../lib/registry';
import { CalculatorShell, type ResultRow } from '../../shells/CalculatorShell';
import type { Messages } from './i18n/en';
import { modes, percentage, type Answer, type Mode } from './logic';

const specs = {
  mode: { kind: 'choice', options: modes },
  a: { kind: 'number', min: -1e15, max: 1e15 },
  b: { kind: 'number', min: -1e15, max: 1e15 },
} as const;
const defaults = { mode: 'of', a: 15, b: 80 };
const fmt = { maximumFractionDigits: 10 };

export default function Percentage({ t, ui }: ToolIslandProps<Messages>) {
  const n = (v: number) => formatNumber(v, ui.tag, fmt);
  // Inputs are typed as "15" meaning 15%, so the formatter gets the fraction.
  const pct = (v: number) => formatNumber(v / 100, ui.tag, { style: 'percent', maximumFractionDigits: 8 });

  const rows = (r: Exclude<Answer, { error: string }>, a: number, b: number): ResultRow[] => {
    switch (r.mode) {
      case 'of':
        return [{ label: formatMessage(ui.tag, t.ofResult, { a: pct(a), b: n(b) }), value: n(r.value), primary: true }];
      case 'whatPercent':
        return [{ label: formatMessage(ui.tag, t.whatResult, { a: n(a), b: n(b) }), value: pct(r.percent), primary: true }];
      case 'change':
        return [
          { label: r.percent >= 0 ? t.increase : t.decrease, value: pct(Math.abs(r.percent)), primary: true },
          { label: t.difference, value: n(r.difference) },
        ];
      case 'apply':
        return [
          { label: formatMessage(ui.tag, t.plus, { b: n(b), a: pct(a) }), value: n(r.increased), primary: true },
          { label: formatMessage(ui.tag, t.minus, { b: n(b), a: pct(a) }), value: n(r.decreased) },
          { label: formatMessage(ui.tag, t.amount, { a: pct(a), b: n(b) }), value: n(r.amount) },
        ];
    }
  };

  return (
    <CalculatorShell
      ui={ui}
      specs={specs}
      defaults={defaults}
      controls={(v, set) => {
        const mode = v.mode as Mode;
        return (
          <>
            <Choices label={t.question} value={mode} onChange={(m) => set('mode', m)} options={modes.map((m) => ({ value: m, label: t.modes[m] }))} />
            <div className="pair">
              <NumberInput label={t.labels[mode].a} value={v.a} onChange={(x) => set('a', x)} locale={ui.tag} formatOptions={fmt} />
              <NumberInput label={t.labels[mode].b} value={v.b} onChange={(x) => set('b', x)} locale={ui.tag} formatOptions={fmt} />
            </div>
          </>
        );
      }}
      compute={(v) => {
        const r = percentage(v.mode as Mode, v.a, v.b);
        if ('error' in r) return { error: t.divideByZero };
        return [...rows(r, v.a, v.b), { label: t.formulaLabel, value: t.formula[r.mode] }];
      }}
      footer={<p className="field-hint step">{t.note}</p>}
    />
  );
}
