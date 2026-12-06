import { useState } from 'react';
import { Choices, Check } from '../../components/controls';
import { OutputText } from '../../components/OutputText';
import { SendTo } from '../../components/SendTo';
import { formatMessage } from '../../i18n/format';
import type { ToolIslandProps } from '../../lib/registry';
import { TextShell } from '../../shells/TextShell';
import type { Messages } from './i18n/en';
import { formatJson, type FormatOptions, type Indent } from './logic';

const EXAMPLE = '{"name":"Toolbox","tools":[{"id":"json-format","ready":true},{"id":"uuid-generator","ready":true}],"version":12345678901234567890}';

export default function JsonFormat({ t, ui, targets }: ToolIslandProps<Messages>) {
  const [mode, setMode] = useState<FormatOptions['mode']>('pretty');
  const [indent, setIndent] = useState<Indent>('2');
  const [sortKeys, setSortKeys] = useState(false);

  return (
    <TextShell
      ui={ui}
      inputs={[{ label: t.input, placeholder: t.placeholder, example: EXAMPLE, accept: 'application/json,.json,.txt', rows: 12 }]}
      options={
        <>
          <Choices label={t.mode} value={mode} onChange={setMode} options={[{ value: 'pretty', label: t.pretty }, { value: 'minify', label: t.minify }]} />
          {mode === 'pretty' && (
            <Choices
              label={t.indent}
              value={indent}
              onChange={setIndent}
              options={[
                { value: '2', label: t.spaces2 },
                { value: '4', label: t.spaces4 },
                { value: 'tab', label: t.tabs },
              ]}
            />
          )}
          <Check isSelected={sortKeys} onChange={setSortKeys}>
            {t.sortKeys}
          </Check>
        </>
      }
    >
      {([input = '']) => {
        const r = formatJson(input, { mode, indent, sortKeys });
        if (r.ok === 'empty') return <div className="panel empty">{t.empty}</div>;
        if (r.ok === false)
          return (
            <div className="panel">
              <p className="status status-err warn" role="alert">
                {formatMessage(ui.tag, ui.text.errorAt, { line: r.error.line, column: r.error.column, message: t.errors[r.error.code] })}
              </p>
            </div>
          );
        return (
          <>
            <OutputText
              ui={ui}
              value={r.output}
              label={ui.text.output}
              fileName={mode === 'minify' ? 'data.min.json' : 'data.json'}
              type="application/json"
              head={<span className="status-ok">{t.valid}</span>}
            />
            <div className="step notes">
              <SendTo label={ui.sendTo} targets={targets} kind="json" items={() => [{ kind: 'text', text: r.output }]} />
            </div>
          </>
        );
      }}
    </TextShell>
  );
}
