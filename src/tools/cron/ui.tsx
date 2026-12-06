import { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { Button } from 'react-aria-components';
import { TextInput } from '../../components/controls';
import { ZoneSelect } from '../../components/ZoneSelect';
import { formatMessage } from '../../i18n/format';
import type { ToolIslandProps } from '../../lib/registry';
import { localZone, relative } from '../../lib/time';
import { describe, describes, loadLocale } from './describe';
import type { Messages } from './i18n/en';
import { check, fieldNames, nextRuns, type CheckError } from './logic';
import './styles.css';

const presets = {
  everyMinute: '* * * * *',
  every5: '*/5 * * * *',
  hourly: '0 * * * *',
  daily: '0 0 * * *',
  weekdays9: '0 9 * * 1-5',
  weekly: '0 9 * * 1',
  monthly: '0 0 1 * *',
  yearly: '0 0 1 1 *',
} as const;
const noop = () => () => {};

export default function CronTool({ t, ui, lang }: ToolIslandProps<Messages>) {
  const [input, setInput] = useState<string>(presets.weekdays9);
  const [zone, setZone] = useState('UTC');
  const [localeReady, setLocaleReady] = useState(lang === 'en' || !describes(lang));
  // "Now" and the viewer's zone exist only in the browser.
  const now = useSyncExternalStore(
    noop,
    () => Math.floor(Date.now() / 60_000) * 60_000,
    () => null,
  );

  useEffect(() => {
    queueMicrotask(() => setZone(localZone()));
    if (lang !== 'en' && describes(lang)) void loadLocale(lang).then(() => setLocaleReady(true));
  }, [lang]);

  const c = check(input);
  // cronstrue writes "AM/PM" in Latin letters even in Arabic, so Arabic gets the 24-hour clock.
  const use24 = useMemo(
    () => lang === 'ar' || ['h23', 'h24'].includes(new Intl.DateTimeFormat(ui.tag, { hour: 'numeric' }).resolvedOptions().hourCycle ?? ''),
    [lang, ui.tag],
  );
  const sentence = useMemo(() => {
    if (!c.ok || !localeReady) return null;
    try {
      return describe(c.expr, describes(lang) ? lang : 'en', use24);
    } catch {
      return '';
    }
  }, [c, lang, localeReady, use24]);
  const runs = useMemo(() => {
    if (!c.ok || now === null) return null;
    try {
      return nextRuns(c.expr, zone, 10, new Date(now));
    } catch {
      return [];
    }
  }, [c, zone, now]);

  const errorText = (e: CheckError) => {
    switch (e.kind) {
      case 'empty':
        return t.errors.empty;
      case 'reboot':
        return t.errors.reboot;
      case 'count':
        return formatMessage(ui.tag, t.errors.count, { count: e.count });
      case 'field':
        return formatMessage(ui.tag, t.errors.field, { field: t.fields[e.field], value: e.value, allowed: t.allowed[e.field] });
    }
  };
  const when = new Intl.DateTimeFormat(ui.tag, { dateStyle: 'full', timeStyle: c.ok && c.seconds ? 'medium' : 'short', timeZone: zone });

  return (
    <div className="ws ws-solo">
      <div className="ws-main io">
        <section aria-labelledby="h-in">
          <h2 id="h-in" className="sr-only">
            {ui.file.settings}
          </h2>
          <div className="form">
            <TextInput
              label={t.expression}
              hint={t.expressionHint}
              value={input}
              onChange={setInput}
              dir="ltr"
              error={c.ok ? null : errorText(c.error)}
            />
            <div className="field">
              <span className="field-label">{t.presetsLabel}</span>
              <div className="chips" role="group" aria-label={t.presetsLabel}>
                {(Object.keys(presets) as (keyof typeof presets)[]).map((k) => (
                  <Button key={k} className="btn btn-sm" onPress={() => setInput(presets[k])}>
                    {t.presets[k]}
                  </Button>
                ))}
              </div>
            </div>
            <ZoneSelect label={t.zone} value={zone} onChange={setZone} />
          </div>
        </section>
        <section aria-labelledby="h-out">
          <h2 id="h-out" className="ws-h">
            {t.meaning}
          </h2>
          {c.ok ? (
            <>
              <p className="cron-sentence" data-testid="sentence" aria-live="polite">
                {sentence === null ? '…' : sentence === '' ? t.noDescription : sentence}
              </p>
              {!describes(lang) && <p className="field-hint">{t.englishOnly}</p>}
              <div className="panel step">
                <table className="kv-table" data-testid="fields">
                  <tbody>
                    {fieldNames
                      .filter((f) => c.fields[f] !== undefined)
                      .map((f) => (
                        <tr key={f}>
                          <th scope="row">{t.fields[f]}</th>
                          <td>
                            <code dir="ltr">{c.fields[f]}</code>
                            <span className="field-hint"> · {t.allowed[f]}</span>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
              <h3 className="step-h step">{formatMessage(ui.tag, t.nextRuns, { zone: zone.replace(/_/g, ' ') })}</h3>
              {runs === null ? (
                <p className="field-hint">…</p>
              ) : runs.length === 0 ? (
                <p className="err-msg">{t.never}</p>
              ) : (
                <ol className="run-list" data-testid="runs">
                  {runs.map((ms) => (
                    <li key={ms}>
                      <span>{when.format(ms)}</span>
                      <span className="field-hint">{relative(ms, now ?? ms, ui.tag)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </>
          ) : (
            <div className="panel empty">{t.fixFirst}</div>
          )}
          <p className="field-hint step">{t.note}</p>
        </section>
      </div>
    </div>
  );
}
