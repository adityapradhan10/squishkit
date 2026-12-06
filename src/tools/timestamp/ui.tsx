import { useEffect, useState } from 'react';
import { Button } from 'react-aria-components';
import { Choices, TextInput } from '../../components/controls';
import { CopyList, type CopyRow } from '../../components/CopyList';
import { Icon } from '../../components/Icon';
import { ZoneSelect } from '../../components/ZoneSelect';
import { formatMessage } from '../../i18n/format';
import { formatList } from '../../lib/format';
import type { ToolIslandProps } from '../../lib/registry';
import { isoIn, localZone, relative } from '../../lib/time';
import type { Messages } from './i18n/en';
import { parseInput, type Unit } from './logic';

/** Wrapped in bidi isolates so they read left-to-right inside Arabic text. */
const EXAMPLES = ['1733326200', '1733326200000', '2024-12-04T15:30:00Z'];

export default function Timestamp({ t, ui }: ToolIslandProps<Messages>) {
  const [input, setInput] = useState('');
  const [unit, setUnit] = useState<Unit>('auto');
  const [zone, setZone] = useState('UTC');
  const [now, setNow] = useState<number | null>(null);

  // The current time and the viewer's zone exist only in the browser, after hydration.
  useEffect(() => {
    const start = Date.now();
    queueMicrotask(() => {
      setNow(start);
      setInput(String(Math.floor(start / 1000)));
      setZone(localZone());
    });
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const r = parseInput(input, unit);
  const rows: CopyRow[] = [];
  if (r.ok) {
    const d = new Date(r.ms);
    rows.push(
      { key: 's', label: t.seconds, value: String(Math.floor(r.ms / 1000)), code: true },
      { key: 'ms', label: t.milliseconds, value: String(Math.floor(r.ms)), code: true },
      { key: 'iso', label: t.isoUtc, value: d.toISOString(), code: true },
      { key: 'isoZone', label: t.isoZone, value: isoIn(r.ms, zone), code: true },
      {
        key: 'local',
        label: t.readable,
        value: new Intl.DateTimeFormat(ui.tag, { dateStyle: 'full', timeStyle: 'long', timeZone: zone }).format(d),
      },
      { key: 'http', label: t.http, value: d.toUTCString(), code: true },
    );
    if (now !== null) rows.push({ key: 'rel', label: t.relative, value: relative(r.ms, now, ui.tag) });
  }
  const error = r.ok || r.error === 'empty' ? null : r.error === 'range' ? t.range : t.invalid;

  return (
    <div className="ws ws-solo">
      <div className="ws-main io">
        <section aria-labelledby="h-in">
          <h2 id="h-in" className="sr-only">
            {ui.text.input}
          </h2>
          <div className="form">
            <TextInput
              label={t.input}
              hint={formatMessage(ui.tag, t.inputHint, {
                examples: formatList(
                  EXAMPLES.map((x) => `\u2066${x}\u2069`),
                  ui.tag,
                ),
              })}
              value={input}
              onChange={setInput}
              error={error}
              dir="ltr"
            />
            <div className="actions">
              <Button className="btn btn-sm" onPress={() => setInput(String(Math.floor(Date.now() / 1000)))}>
                <Icon name="refresh" />
                <span>{t.useNow}</span>
              </Button>
            </div>
            <Choices
              label={t.unit}
              value={unit}
              onChange={setUnit}
              options={[
                { value: 'auto', label: t.auto },
                { value: 's', label: t.seconds },
                { value: 'ms', label: t.milliseconds },
                { value: 'us', label: t.microseconds },
                { value: 'ns', label: t.nanoseconds },
              ]}
            />
            <ZoneSelect label={t.zone} value={zone} onChange={setZone} />
          </div>
        </section>
        <section aria-labelledby="h-out">
          <h2 id="h-out" className="ws-h">
            {ui.calculator.result}
          </h2>
          <div className="panel" aria-live="polite">
            {r.ok ? <CopyList ui={ui} rows={rows} label={ui.calculator.result} /> : <p className="empty">{t.empty}</p>}
          </div>
          {r.ok && r.unit !== 'date' && unit === 'auto' && (
            <p className="field-hint step" data-testid="detected">
              {t.detected[r.unit]}
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
