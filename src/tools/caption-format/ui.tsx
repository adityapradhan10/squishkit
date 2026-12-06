import { useState } from 'react';
import { Check } from '../../components/controls';
import { OutputText } from '../../components/OutputText';
import { SendTo } from '../../components/SendTo';
import { formatMessage } from '../../i18n/format';
import { formatNumber } from '../../lib/format';
import type { ToolIslandProps } from '../../lib/registry';
import { TextShell } from '../../shells/TextShell';
import type { Messages } from './i18n/en';
import { check, formatCaption, type FormatOptions } from './logic';
import './styles.css';

const EXAMPLE = `Big news: our open-source toolbox is live! 🎉 #launch

Everything runs in your browser, so your files stay with you. #privacy #opensource   
Try it today → https://example.com #launch`;

export default function CaptionFormat({ t, ui, targets }: ToolIslandProps<Messages>) {
  const [o, setO] = useState<FormatOptions>({ tagsToEnd: false, dedupeTags: true, keepBlankLines: false });
  const set = (k: keyof FormatOptions, v: boolean) => setO((p) => ({ ...p, [k]: v }));
  const n = (v: number) => formatNumber(v, ui.tag);
  return (
    <TextShell
      ui={ui}
      inputs={[{ label: t.input, placeholder: t.placeholder, example: EXAMPLE, accept: 'text/plain,.txt,.md', rows: 8 }]}
      options={
        <fieldset className="checks">
          <legend className="field-label">{t.format}</legend>
          <Check isSelected={o.dedupeTags} onChange={(v) => set('dedupeTags', v)}>
            {t.dedupeTags}
          </Check>
          <Check isSelected={o.tagsToEnd} onChange={(v) => set('tagsToEnd', v)}>
            {t.tagsToEnd}
          </Check>
          <Check isSelected={o.keepBlankLines} onChange={(v) => set('keepBlankLines', v)}>
            {t.keepBlankLines}
          </Check>
        </fieldset>
      }
    >
      {([input = '']) => {
        if (!input.trim()) return <div className="panel empty">{t.empty}</div>;
        const out = formatCaption(input, o);
        const checks = check(out);
        return (
          <>
            <OutputText ui={ui} value={out} label={ui.text.output} fileName="caption.txt" />
            <div className="panel step">
              <table className="kv-table" data-testid="limits">
                <caption className="sr-only">{t.limits}</caption>
                <thead className="sr-only">
                  <tr>
                    <th scope="col">{t.platform}</th>
                    <th scope="col">{t.length}</th>
                  </tr>
                </thead>
                <tbody>
                  {checks.map((c) => (
                    <tr key={c.platform.id} data-platform={c.platform.id}>
                      <th scope="row">{t.platforms[c.platform.id]}</th>
                      <td>
                        <bdi className="num-out">
                          {n(c.count)} / {n(c.platform.limit)}
                        </bdi>{' '}
                        {c.over > 0 ? (
                          <span className="status-err">{formatMessage(ui.tag, t.over, { count: c.over })}</span>
                        ) : (
                          <span className="status-ok">{t.fits}</span>
                        )}
                        {c.tagsOver > 0 && <span className="status-err"> · {formatMessage(ui.tag, t.tagsOver, { max: c.platform.maxHashtags ?? 0 })}</span>}
                        {c.preview !== undefined && (
                          <span className="field-hint preview-cut">
                            {formatMessage(ui.tag, t.fold, { count: c.platform.fold ?? 0 })} <q dir="auto">{c.preview}…</q>
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="field-hint pad">{t.limitsNote}</p>
            </div>
            <div className="step notes">
              <SendTo label={ui.sendTo} targets={targets} kind="text" items={() => [{ kind: 'text', text: out }]} />
            </div>
          </>
        );
      }}
    </TextShell>
  );
}
