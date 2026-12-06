import { Icon } from '../../components/Icon';
import { OutputText } from '../../components/OutputText';
import { SendTo } from '../../components/SendTo';
import type { ToolIslandProps } from '../../lib/registry';
import { TextShell } from '../../shells/TextShell';
import type { Messages } from './i18n/en';
import { decodeJwt, relativeParts } from './logic';

const EXAMPLE =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';

export default function JwtDecode({ t, ui, targets }: ToolIslandProps<Messages>) {
  return (
    <TextShell ui={ui} inputs={[{ label: t.input, placeholder: t.placeholder, example: EXAMPLE, rows: 6 }]} outputLabel={t.decoded}>
      {([input = '']) => {
        const r = decodeJwt(input);
        if (r.ok === 'empty') return <div className="panel empty">{t.empty}</div>;
        if (r.ok === false)
          return (
            <div className="panel">
              <p className="status status-err warn" role="alert">
                {t.errors[r.error]}
              </p>
            </div>
          );
        const v = r.value;
        const dates = new Intl.DateTimeFormat(ui.tag, { dateStyle: 'medium', timeStyle: 'long' });
        const rel = new Intl.RelativeTimeFormat(ui.tag, { numeric: 'auto' });
        const alg = typeof v.header['alg'] === 'string' ? v.header['alg'] : '—';
        return (
          <div className="form">
            <div className="panel">
              <p className="warn">
                <Icon name="alert" />
                <span>{t.notVerified}</span>
              </p>
              <table className="kv-table">
                <tbody>
                  <tr>
                    <th scope="row">{t.statusLabel}</th>
                    <td className={v.status === 'expired' || v.status === 'notYet' ? 'status-err' : ''}>{t.status[v.status]}</td>
                  </tr>
                  <tr>
                    <th scope="row">{t.algorithm}</th>
                    <td dir="ltr">{alg}</td>
                  </tr>
                  {v.times.map((c) => {
                    const [n, unit] = relativeParts(c.date.getTime() - Date.now());
                    return (
                      <tr key={c.name}>
                        <th scope="row">
                          {t.claims[c.name]} <code dir="ltr">{c.name}</code>
                        </th>
                        <td>
                          <time dateTime={c.date.toISOString()}>{dates.format(c.date)}</time> · {rel.format(n, unit)}
                        </td>
                      </tr>
                    );
                  })}
                  {(['iss', 'sub', 'aud'] as const).map((k) =>
                    v.payload?.[k] !== undefined ? (
                      <tr key={k}>
                        <th scope="row">
                          {t.claims[k]} <code dir="ltr">{k}</code>
                        </th>
                        <td dir="ltr">{typeof v.payload[k] === 'string' ? v.payload[k] : JSON.stringify(v.payload[k])}</td>
                      </tr>
                    ) : null,
                  )}
                </tbody>
              </table>
            </div>
            <OutputText ui={ui} value={v.payloadText} label={t.payload} fileName="payload.json" type="application/json" head={<b>{t.payload}</b>} />
            <OutputText ui={ui} value={v.headerText} label={t.header} fileName="header.json" type="application/json" head={<b>{t.header}</b>} />
            <div className="notes">
              <SendTo label={ui.sendTo} targets={targets} kind="json" items={() => [{ kind: 'text', text: v.payloadText }]} />
            </div>
          </div>
        );
      }}
    </TextShell>
  );
}
