import { useState } from 'react';
import { Choices } from '../../components/controls';
import { OutputText } from '../../components/OutputText';
import { SendTo } from '../../components/SendTo';
import type { ToolIslandProps } from '../../lib/registry';
import { TextShell } from '../../shells/TextShell';
import type { Messages } from './i18n/en';
import { convertCase, styles, type CaseStyle } from './logic';

/** Code styles show their own name as the example label, so it reads the same in every language. */
const codeLabels: Partial<Record<CaseStyle, string>> = {
  camel: 'camelCase',
  pascal: 'PascalCase',
  snake: 'snake_case',
  kebab: 'kebab-case',
  constant: 'CONSTANT_CASE',
  dot: 'dot.case',
};

export default function CaseConvert({ t, ui, targets }: ToolIslandProps<Messages>) {
  const [style, setStyle] = useState<CaseStyle>('title');
  return (
    <TextShell
      ui={ui}
      inputs={[{ label: t.input, placeholder: t.placeholder, example: t.example, accept: 'text/plain,.txt,.md,.csv', rows: 8 }]}
      options={
        <Choices
          label={t.style}
          value={style}
          onChange={setStyle}
          options={styles.map((s) => ({ value: s, label: codeLabels[s] ?? t.styles[s as keyof Messages['styles']] }))}
        />
      }
    >
      {([input = '']) => {
        if (!input) return <div className="panel empty">{t.empty}</div>;
        const out = convertCase(input, style, ui.tag);
        return (
          <>
            <OutputText ui={ui} value={out} label={ui.text.output} fileName="text.txt" foot={<p className="field-hint">{codeLabels[style] ? t.codeHint : t.proseHint}</p>} />
            <div className="step notes">
              <SendTo label={ui.sendTo} targets={targets} kind="text" items={() => [{ kind: 'text', text: out }]} />
            </div>
          </>
        );
      }}
    </TextShell>
  );
}
