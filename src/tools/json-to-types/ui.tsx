import { useMemo, useState } from 'react';
import { Choices, TextInput } from '../../components/controls';
import { OutputText } from '../../components/OutputText';
import { formatMessage } from '../../i18n/format';
import type { ToolIslandProps } from '../../lib/registry';
import type { ShellStrings } from '../../lib/shell-strings';
import { TextShell } from '../../shells/TextShell';
import type { Messages } from './i18n/en';
import { fileNames, generate, languages, type Language } from './logic';

const EXAMPLE = JSON.stringify(
  {
    id: 42,
    name: 'Ana López',
    email: 'ana@example.com',
    verified: true,
    rating: 4.5,
    address: { city: 'Madrid', postcode: '28013' },
    orders: [
      { id: 'A-1', total: 19.99, items: ['book'], note: null },
      { id: 'B-2', total: 5, items: [], gift: true },
    ],
    'last-login': '2026-11-30T09:15:00Z',
  },
  null,
  2,
);

const labels: Record<Language, string> = { typescript: 'TypeScript', zod: 'Zod', go: 'Go', rust: 'Rust (serde)', python: 'Python' };

export default function JsonToTypes({ t, ui }: ToolIslandProps<Messages>) {
  const [language, setLanguage] = useState<Language>('typescript');
  const [root, setRoot] = useState('Root');
  return (
    <TextShell
      ui={ui}
      inputs={[{ label: t.input, placeholder: t.placeholder, example: EXAMPLE, accept: 'application/json,.json,.txt', rows: 12 }]}
      options={
        <div className="pair">
          <Choices label={t.language} value={language} onChange={setLanguage} options={languages.map((l) => ({ value: l, label: labels[l] }))} />
          <TextInput label={t.rootName} value={root} onChange={setRoot} hint={t.rootHint} dir="ltr" />
        </div>
      }
    >
      {([input = '']) => <Result input={input} language={language} root={root} t={t} ui={ui} />}
    </TextShell>
  );
}

function Result({ input, language, root, t, ui }: { input: string; language: Language; root: string; t: Messages; ui: ShellStrings }) {
  const r = useMemo(() => generate(input, language, root), [input, language, root]);
  if (r.ok === 'empty') return <div className="panel empty">{t.empty}</div>;
  if (r.ok === false)
    return (
      <div className="panel">
        <p className="status status-err warn" role="alert">
          {formatMessage(ui.tag, ui.text.errorAt, { line: r.line, column: r.column, message: t.badJson })}
        </p>
      </div>
    );
  return (
    <OutputText
      ui={ui}
      value={r.code}
      label={ui.text.output}
      fileName={fileNames[language]}
      send
      head={<span className="status-ok">{formatMessage(ui.tag, t.made, { count: r.types })}</span>}
      foot={
        <>
          {r.list && <p className="field-hint">{t.listHint}</p>}
          <p className="field-hint">{t.notes[language]}</p>
        </>
      }
    />
  );
}
