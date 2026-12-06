import { useMemo, useState } from 'react';
import { Button } from 'react-aria-components';
import { TextInput } from '../../components/controls';
import { Icon } from '../../components/Icon';
import { SendTo, useSendTargets } from '../../components/SendTo';
import { formatMessage } from '../../i18n/format';
import { copyText, saveText } from '../../lib/download';
import type { ToolIslandProps } from '../../lib/registry';
import type { ShellStrings } from '../../lib/shell-strings';
import { TextShell } from '../../shells/TextShell';
import type { Messages } from './i18n/en';
import { diff, formatPath, parseJson, patchText, report, stringify, type Change, type J } from './logic';
import './styles.css';

const EXAMPLE_A = JSON.stringify(
  {
    name: 'api',
    version: '1.4.0',
    replicas: 2,
    env: { REGION: 'eu-west-1', DEBUG: false },
    users: [
      { id: 1, name: 'Ana' },
      { id: 2, name: 'राम' },
    ],
  },
  null,
  2,
);
const EXAMPLE_B = JSON.stringify(
  {
    name: 'api',
    version: '1.5.0',
    env: { DEBUG: false, REGION: 'ap-south-1', TZ: 'UTC' },
    users: [
      { id: 1, name: 'Ana' },
      { id: 3, name: '王芳' },
      { id: 2, name: 'राम' },
    ],
    replicas: 2.0,
  },
  null,
  2,
).replace('"replicas": 2', '"replicas": 2.0');

/** How many changes are listed on the page; copy and download always include all of them. */
const SHOW = 500;

export default function JsonDiff({ t, ui }: ToolIslandProps<Messages>) {
  const [matchKey, setMatchKey] = useState('');
  return (
    <TextShell
      ui={ui}
      inputs={[
        { label: t.original, placeholder: t.placeholder, example: EXAMPLE_A, accept: 'application/json,.json,.txt', rows: 12 },
        { label: t.changed, placeholder: t.placeholder, example: EXAMPLE_B, accept: 'application/json,.json,.txt', rows: 12 },
      ]}
      options={<TextInput label={t.matchKey} value={matchKey} onChange={setMatchKey} hint={t.matchKeyHint} placeholder="id" dir="ltr" />}
    >
      {([a = '', b = '']) => <Result a={a} b={b} matchKey={matchKey.trim()} t={t} ui={ui} />}
    </TextShell>
  );
}

function short(v: J): string {
  const s = stringify(v);
  return s.length > 160 ? `${s.slice(0, 157)}…` : s;
}

function Row({ c, t }: { c: Change; t: Messages }) {
  const sign = c.kind === 'added' ? '+' : c.kind === 'removed' ? '−' : '~';
  return (
    <li className={`jd-row jd-${c.kind}`}>
      <span className="jd-sign" aria-hidden="true">
        {sign}
      </span>
      <span className="sr-only">{t.kinds[c.kind]}</span>
      <code className="jd-path">{formatPath(c.path)}</code>
      <span className="jd-vals">
        {c.kind === 'changed' ? (
          <>
            <del>{short(c.before!)}</del>
            <span aria-hidden="true"> → </span>
            <span className="sr-only"> {t.to} </span>
            <ins>{short(c.after!)}</ins>
          </>
        ) : c.kind === 'added' ? (
          <ins>{short(c.after!)}</ins>
        ) : (
          <del>{short(c.before!)}</del>
        )}
      </span>
    </li>
  );
}

function Result({ a, b, matchKey, t, ui }: { a: string; b: string; matchKey: string; t: Messages; ui: ShellStrings }) {
  const targets = useSendTargets();
  const [copied, setCopied] = useState<string | null>(null);
  const pa = useMemo(() => parseJson(a), [a]);
  const pb = useMemo(() => parseJson(b), [b]);
  const r = useMemo(() => (pa.ok === true && pb.ok === true ? diff(pa.value, pb.value, { matchKey }) : null), [pa, pb, matchKey]);
  if (pa.ok === 'empty' || pb.ok === 'empty') return <div className="panel empty">{t.empty}</div>;
  if (pa.ok === false || pb.ok === false)
    return (
      <div className="panel">
        {[pa, pb].map((p, i) =>
          p.ok === false ? (
            <p className="status status-err warn" role="alert" key={i}>
              {i === 0 ? t.original : t.changed}:{' '}
              {formatMessage(ui.tag, ui.text.errorAt, { line: p.line, column: p.column, message: t.badJson })}
            </p>
          ) : null,
        )}
      </div>
    );
  if (!r) return null;
  const count = (k: Change['kind']) => r.changes.filter((c) => c.kind === k).length;
  const text = report(r.changes);
  return (
    <>
      <div className="panel">
        <div className="panel-head" aria-live="polite">
          {r.changes.length === 0 ? (
            <span className="status-ok">{t.identical}</span>
          ) : (
            <span>
              <span className="sum-add">{formatMessage(ui.tag, t.added, { count: count('added') })}</span>
              {' · '}
              <span className="sum-del">{formatMessage(ui.tag, t.removed, { count: count('removed') })}</span>
              {' · '}
              <b>{formatMessage(ui.tag, t.changedCount, { count: count('changed') })}</b>
            </span>
          )}
          <span className="actions">
            <Button className="btn btn-sm" isDisabled={!r.changes.length} onPress={async () => (await copyText(text)) && setCopied(text)}>
              <Icon name={copied === text ? 'check' : 'copy'} />
              <span aria-live="polite">{copied === text ? ui.common.copied : t.copyReport}</span>
            </Button>
            <Button
              className="btn btn-sm"
              isDisabled={!r.changes.length || !r.patch}
              onPress={() => saveText(patchText(r.patch!), 'changes.patch.json', 'application/json-patch+json')}
            >
              <Icon name="download" />
              <span>{t.downloadPatch}</span>
            </Button>
          </span>
        </div>
        {r.changes.length > 0 && (
          <ol className="jd-list" data-testid="changes" dir="ltr">
            {r.changes.slice(0, SHOW).map((c, i) => (
              <Row c={c} t={t} key={i} />
            ))}
          </ol>
        )}
        {(r.changes.length > SHOW || !r.patch) && (
          <div className="panel-foot">
            {r.changes.length > SHOW && <p className="field-hint">{formatMessage(ui.tag, t.more, { count: r.changes.length - SHOW })}</p>}
            {!r.patch && <p className="field-hint">{t.noPatch}</p>}
          </div>
        )}
      </div>
      {r.changes.length > 0 && (
        <div className="step notes">
          <SendTo label={ui.sendTo} targets={targets} kind="text" items={() => [{ kind: 'text', text }]} />
        </div>
      )}
    </>
  );
}
