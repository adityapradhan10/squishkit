import { useId, useMemo, useState } from 'react';
import { Button } from 'react-aria-components';
import { Icon } from '../../components/Icon';
import { SendTo } from '../../components/SendTo';
import { formatMessage } from '../../i18n/format';
import { copyText } from '../../lib/download';
import type { ToolIslandProps } from '../../lib/registry';
import { useToolInput } from '../../shells/useToolInput';
import type { Messages } from './i18n/en';
import {
  decodeComponent,
  defaultPorts,
  isTracking,
  parseQuery,
  parseUrl,
  readable,
  sortParams,
  splitQuery,
  unicodeHost,
  withParams,
  type Param,
} from './logic';
import './styles.css';

const EXAMPLE =
  'https://xn--p1b6ci4b4b3a.example/खोज/परिणाम?q=%E0%A4%AE%E0%A5%81%E0%A4%82%E0%A4%AC%E0%A4%88+hotels&page=2&utm_source=newsletter&utm_medium=email&fbclid=IwAR0abc&lang=hi#reviews';

function CopyButton(props: { value: string; label: string; copied: string | null; done: string; onCopied: (v: string) => void }) {
  const done = props.copied === props.value;
  return (
    <Button className="btn btn-sm" onPress={async () => (await copyText(props.value)) && props.onCopied(props.value)}>
      <Icon name={done ? 'check' : 'copy'} />
      <span aria-live="polite">{done ? props.done : props.label}</span>
    </Button>
  );
}

export default function UrlParse({ t, ui, targets }: ToolIslandProps<Messages>) {
  const [text, setText] = useState('');
  const [copied, setCopied] = useState<string | null>(null);
  const id = useId();
  useToolInput({ onText: (s) => setText(s.trim()) });
  const parsed = useMemo(() => parseUrl(text), [text]);
  const params = useMemo(() => parseQuery(splitQuery(text).query), [text]);
  const setParams = (next: readonly Param[]) => setText(withParams(text, next));
  const edit = (i: number, change: Partial<Pick<Param, 'key' | 'value'>>) =>
    setParams(params.map((p, j) => (j === i ? { ...p, ...change, raw: null } : p)));
  const trackers = params.filter((p) => isTracking(p.key)).length;

  const rows: [string, string][] = [];
  if (parsed.ok === true) {
    const u = parsed.url;
    rows.push([t.parts.scheme, u.protocol.replace(/:$/, '')]);
    if (u.username) rows.push([t.parts.username, decodeComponent(u.username)]);
    if (u.password) rows.push([t.parts.password, decodeComponent(u.password)]);
    if (u.hostname) {
      const host = unicodeHost(u.hostname);
      rows.push([t.parts.host, host]);
      if (host !== u.hostname) rows.push([t.parts.punycode, u.hostname]);
      rows.push([
        t.parts.port,
        u.port || (defaultPorts[u.protocol] ? formatMessage(ui.tag, t.defaultPort, { port: defaultPorts[u.protocol]! }) : '—'),
      ]);
    }
    rows.push([t.parts.path, decodeComponent(u.pathname) || '/']);
    if (u.search) rows.push([t.parts.query, decodeComponent(u.search.slice(1))]);
    if (u.hash) rows.push([t.parts.fragment, decodeComponent(u.hash.slice(1))]);
    if (u.origin !== 'null') rows.push([t.parts.origin, u.origin]);
  }

  return (
    <div className="ws ws-solo">
      <div className="ws-main io">
        <section aria-labelledby="h-input">
          <h2 id="h-input" className="sr-only">
            {ui.text.input}
          </h2>
          <div className="form">
            <div className="field">
              <div className="field-label">
                <label htmlFor={id}>{t.input}</label>
                <span className="actions">
                  <Button className="btn btn-sm btn-ghost" onPress={() => setText(EXAMPLE)}>
                    {ui.common.tryExample}
                  </Button>
                  {text && (
                    <Button className="btn btn-sm btn-ghost" onPress={() => setText('')}>
                      {ui.common.clear}
                    </Button>
                  )}
                </span>
              </div>
              <textarea
                id={id}
                className="textarea"
                rows={3}
                dir="ltr"
                spellCheck={false}
                autoCapitalize="off"
                autoComplete="off"
                placeholder="https://example.com/path?key=value#section"
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
              {parsed.ok === false && (
                <p className="status status-err" role="alert">
                  {t.invalid}
                </p>
              )}
              {parsed.ok === true && parsed.assumed && <p className="field-hint">{t.assumed}</p>}
            </div>
          </div>
        </section>
        <section aria-labelledby="h-output">
          <h2 id="h-output" className="ws-h">
            {t.parts.title}
          </h2>
          {parsed.ok !== true ? (
            <div className="panel empty">{t.empty}</div>
          ) : (
            <>
              <div className="panel">
                <div className="panel-head">
                  <span className="status-ok">{t.valid}</span>
                  <span className="actions">
                    <CopyButton
                      value={parsed.url.href}
                      label={t.copyEncoded}
                      copied={copied}
                      done={ui.common.copied}
                      onCopied={setCopied}
                    />
                    <CopyButton
                      value={readable(parsed.url)}
                      label={t.copyReadable}
                      copied={copied}
                      done={ui.common.copied}
                      onCopied={setCopied}
                    />
                  </span>
                </div>
                <table className="kv-table url-parts">
                  <tbody>
                    {rows.map(([k, v]) => (
                      <tr key={k}>
                        <th scope="row">{k}</th>
                        <td dir="auto">
                          <bdi className="mono">{v}</bdi>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="panel step">
                <div className="panel-head">
                  <b>{formatMessage(ui.tag, t.paramCount, { count: params.length })}</b>
                  <span className="actions">
                    <Button
                      className="btn btn-sm"
                      isDisabled={!trackers}
                      onPress={() => setParams(params.filter((p) => !isTracking(p.key)))}
                    >
                      <Icon name="trash" />
                      <span>{formatMessage(ui.tag, t.removeTracking, { count: trackers })}</span>
                    </Button>
                    <Button className="btn btn-sm" isDisabled={params.length < 2} onPress={() => setParams(sortParams(params))}>
                      {t.sort}
                    </Button>
                    <Button className="btn btn-sm" onPress={() => setParams([...params, { key: '', value: '', raw: null }])}>
                      <Icon name="plus" />
                      <span>{t.add}</span>
                    </Button>
                  </span>
                </div>
                {params.length > 0 && (
                  <ol className="qp-list">
                    {params.map((p, i) => (
                      <li key={i} className={isTracking(p.key) ? 'qp is-tracking' : 'qp'}>
                        <input
                          className="input mono"
                          dir="auto"
                          aria-label={formatMessage(ui.tag, t.nameN, { n: i + 1 })}
                          value={p.key}
                          onChange={(e) => edit(i, { key: e.target.value })}
                          spellCheck={false}
                        />
                        <input
                          className="input mono"
                          dir="auto"
                          aria-label={formatMessage(ui.tag, t.valueN, { n: i + 1 })}
                          value={p.value}
                          onChange={(e) => edit(i, { value: e.target.value })}
                          spellCheck={false}
                        />
                        <Button
                          className="btn btn-sm btn-ghost"
                          aria-label={formatMessage(ui.tag, t.removeN, { n: i + 1 })}
                          onPress={() => setParams(params.filter((_, j) => j !== i))}
                        >
                          <Icon name="trash" />
                        </Button>
                        {isTracking(p.key) && <span className="field-hint qp-note">{t.tracker}</span>}
                      </li>
                    ))}
                  </ol>
                )}
                <p className="field-hint pad">{t.editHint}</p>
              </div>
              <div className="step notes">
                <SendTo label={ui.sendTo} targets={targets} kind="text" items={() => [{ kind: 'text', text: parsed.url.href }]} />
              </div>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
