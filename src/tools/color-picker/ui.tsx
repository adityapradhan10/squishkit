import { useEffect, useState } from 'react';
import { ColorField } from '../../components/ColorField';
import { CopyList } from '../../components/CopyList';
import { formatMessage } from '../../i18n/format';
import { formatNumber } from '../../lib/format';
import type { ToolIslandProps } from '../../lib/registry';
import type { Messages } from './i18n/en';
import { describe, rowKeys } from './logic';
import './styles.css';

const DEFAULT = '#2f6fdf';

export default function ColorPicker({ t, ui }: ToolIslandProps<Messages>) {
  const [value, setValue] = useState(DEFAULT);

  // The link keeps the color (?c=…), so a color can be shared.
  useEffect(() => {
    const c = new URLSearchParams(location.search).get('c');
    if (c) queueMicrotask(() => setValue(c));
  }, []);
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    if (value === DEFAULT || !value.trim()) q.delete('c');
    else q.set('c', value);
    const s = q.toString();
    history.replaceState(history.state, '', `${location.pathname}${s ? `?${s}` : ''}${location.hash}`);
  }, [value]);

  const d = describe(value);
  const ratio = (r: number) =>
    `${formatNumber(Math.floor(r * 100) / 100, ui.tag, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}:1`;

  return (
    <div className="ws ws-solo">
      <div className="ws-main io">
        <section aria-labelledby="h-in">
          <h2 id="h-in" className="sr-only">
            {ui.file.settings}
          </h2>
          <div className="form">
            <ColorField
              label={t.color}
              hint={t.colorHint}
              value={value}
              onChange={setValue}
              pickLabel={t.pick}
              error={value.trim() && !d ? t.invalid : null}
            />
          </div>
        </section>
        <section aria-labelledby="h-out">
          <h2 id="h-out" className="ws-h">
            {t.values}
          </h2>
          {d ? (
            <>
              <div className="swatch-big" role="img" aria-label={formatMessage(ui.tag, t.swatch, { color: d.values.hex })}>
                <span style={{ background: value }} />
              </div>
              <p className="field-hint step" data-testid="name">
                {d.nameDistance < 0.5
                  ? formatMessage(ui.tag, t.nameExact, { name: d.name })
                  : formatMessage(ui.tag, t.nameClose, { name: d.name })}
                {' · '}
                {formatMessage(ui.tag, t.contrast, { white: ratio(d.onWhite), black: ratio(d.onBlack) })}
              </p>
              {!d.inSrgb && <p className="field-hint">{t.outOfGamut}</p>}
              <div className="panel step">
                <CopyList
                  ui={ui}
                  label={t.values}
                  rows={rowKeys.map((k) => ({ key: k, label: t.rows[k], value: d.values[k], code: true }))}
                />
              </div>
            </>
          ) : (
            <div className="panel empty">{t.empty}</div>
          )}
        </section>
      </div>
    </div>
  );
}
