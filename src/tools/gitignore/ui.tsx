import { useEffect, useMemo, useState } from 'react';
import { Button } from 'react-aria-components';
import { Check, TextArea, TextInput } from '../../components/controls';
import { Icon } from '../../components/Icon';
import { OutputText } from '../../components/OutputText';
import { formatMessage } from '../../i18n/format';
import type { ToolIslandProps } from '../../lib/registry';
import type { Messages } from './i18n/en';
import { catalog, source } from './catalog';
import { combine, search } from './logic';
import './styles.css';

const POPULAR = ['Node', 'Python', 'Java', 'Go', 'Rust', 'VisualStudio', 'macOS', 'Windows', 'Linux', 'VisualStudioCode', 'JetBrains'];
const groupOf = new Map(catalog.map((t) => [t.id, t.group]));

export default function Gitignore({ t, ui }: ToolIslandProps<Messages>) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [dedupe, setDedupe] = useState(true);
  const [custom, setCustom] = useState('');
  const [templates, setTemplates] = useState<Record<string, string> | null>(null);
  const [failed, setFailed] = useState(false);

  // The template texts (about 40 kB compressed) load once, after the page is up.
  useEffect(() => {
    let live = true;
    import('./templates.json').then(
      (m) => live && setTemplates(m.default as Record<string, string>),
      () => live && setFailed(true),
    );
    return () => {
      live = false;
    };
  }, []);

  const results = useMemo(() => search(query), [query]);
  const toggle = (id: string, on: boolean) => setSelected((s) => (on ? (s.includes(id) ? s : [...s, id]) : s.filter((x) => x !== id)));
  const out = useMemo(() => (templates ? combine(selected, templates, custom, { dedupe }) : null), [templates, selected, custom, dedupe]);

  return (
    <div className="ws ws-solo">
      <div className="ws-main io">
        <section aria-labelledby="h-input">
          <h2 id="h-input" className="sr-only">
            {ui.text.input}
          </h2>
          <div className="form">
            <div className="field">
              <span className="field-label">{t.popular}</span>
              <div className="gi-chips">
                {POPULAR.map((id) => (
                  <Button
                    key={id}
                    className="btn btn-sm gi-chip"
                    aria-pressed={selected.includes(id)}
                    onPress={() => toggle(id, !selected.includes(id))}
                  >
                    {selected.includes(id) && <Icon name="check" />}
                    <span>{id}</span>
                  </Button>
                ))}
              </div>
            </div>
            <TextInput
              label={t.search}
              value={query}
              onChange={setQuery}
              placeholder={t.searchPlaceholder}
              hint={formatMessage(ui.tag, t.count, { count: results.length })}
            />
            <div className="gi-list" role="group" aria-label={t.templates}>
              {results.map((id) => (
                <Check key={id} isSelected={selected.includes(id)} onChange={(on) => toggle(id, on)}>
                  {id} <span className="field-hint">{groupOf.get(id) === 'global' ? t.global : t.language}</span>
                </Check>
              ))}
              {!results.length && <p className="field-hint">{t.noMatch}</p>}
            </div>
            {selected.length > 0 && (
              <div className="field">
                <span className="field-label">{formatMessage(ui.tag, t.selected, { count: selected.length })}</span>
                <div className="gi-chips">
                  {selected.map((id) => (
                    <Button
                      key={id}
                      className="btn btn-sm gi-chip"
                      aria-label={formatMessage(ui.tag, t.remove, { name: id })}
                      onPress={() => toggle(id, false)}
                    >
                      <span>{id}</span>
                      <Icon name="x" />
                    </Button>
                  ))}
                </div>
              </div>
            )}
            <TextArea label={t.custom} value={custom} onChange={setCustom} rows={4} hint={t.customHint} placeholder={'.env\n/secrets/'} />
            <Check isSelected={dedupe} onChange={setDedupe}>
              {t.dedupe}
            </Check>
          </div>
        </section>
        <section aria-labelledby="h-output">
          <h2 id="h-output" className="ws-h">
            {ui.text.output}
          </h2>
          {failed ? (
            <div className="panel">
              <p className="err-msg pad" role="alert">
                {t.loadFailed}
              </p>
            </div>
          ) : !out ? (
            <div className="panel empty">{ui.file.working}</div>
          ) : !out.text ? (
            <div className="panel empty">{t.empty}</div>
          ) : (
            <OutputText
              ui={ui}
              value={out.text}
              label={ui.text.output}
              fileName=".gitignore"
              send
              type="application/octet-stream"
              foot={
                <span className="field-hint">
                  {t.rename}{' '}
                  {formatMessage(ui.tag, t.source, {
                    commit: source.commit.slice(0, 7),
                    date: new Intl.DateTimeFormat(ui.tag, { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(source.date)),
                  })}
                </span>
              }
              head={
                <>
                  <span className="status-ok">{formatMessage(ui.tag, t.made, { count: selected.length })}</span>
                  {out.removed > 0 && <> · {formatMessage(ui.tag, t.removed, { count: out.removed })}</>}
                </>
              }
            />
          )}
        </section>
      </div>
    </div>
  );
}
