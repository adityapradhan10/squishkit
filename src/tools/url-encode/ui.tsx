import { useState } from 'react';
import { Choices } from '../../components/controls';
import { OutputText } from '../../components/OutputText';
import { formatMessage } from '../../i18n/format';
import type { ToolIslandProps } from '../../lib/registry';
import { TextShell } from '../../shells/TextShell';
import type { Messages } from './i18n/en';
import { urlDecode, urlEncode, type Scope } from './logic';

export default function UrlEncode({ t, ui }: ToolIslandProps<Messages>) {
  const [mode, setMode] = useState<'encode' | 'decode'>('encode');
  const [scope, setScope] = useState<Scope>('component');
  return (
    <TextShell
      ui={ui}
      inputs={[{ label: mode === 'encode' ? t.inputEncode : t.inputDecode, placeholder: t.placeholder, example: mode === 'encode' ? t.exampleEncode : t.exampleDecode, rows: 6 }]}
      options={
        <>
          <Choices
            label={t.mode}
            value={mode}
            onChange={setMode}
            options={[
              { value: 'encode', label: t.encode },
              { value: 'decode', label: t.decode },
            ]}
          />
          <Choices
            label={t.scope}
            value={scope}
            onChange={setScope}
            options={[
              { value: 'component', label: t.component },
              { value: 'url', label: t.url },
              { value: 'form', label: t.form },
            ]}
          />
          <p className="field-hint">{t.hints[scope]}</p>
        </>
      }
    >
      {([input = '']) => {
        if (!input) return <div className="panel empty">{t.empty}</div>;
        if (mode === 'encode') return <OutputText ui={ui} value={urlEncode(input, scope)} label={ui.text.output} fileName="encoded.txt" send />;
        const r = urlDecode(input, scope);
        if (!r.ok)
          return (
            <div className="panel">
              <p className="err-msg pad" role="alert">
                {formatMessage(ui.tag, t.invalid, { position: r.at + 1 })}
              </p>
            </div>
          );
        return <OutputText ui={ui} value={r.text} label={ui.text.output} fileName="decoded.txt" send />;
      }}
    </TextShell>
  );
}
