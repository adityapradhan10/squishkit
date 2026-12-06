import { useState } from 'react';
import { Button } from 'react-aria-components';
import { Check, Choices } from '../../components/controls';
import { Icon } from '../../components/Icon';
import { formatMessage } from '../../i18n/format';
import { saveText } from '../../lib/download';
import type { ToolIslandProps } from '../../lib/registry';
import { TextShell } from '../../shells/TextShell';
import type { Messages } from './i18n/en';
import { diffTexts, unifiedPatch, type Mode, type Seg } from './logic';
import './styles.css';

function Segs({ segs }: { segs: Seg[] }) {
  return (
    <>
      {segs.map((s, i) =>
        s.kind === 'add' ? (
          <ins className="d" key={i}>
            {s.text}
          </ins>
        ) : s.kind === 'del' ? (
          <del className="d" key={i}>
            {s.text}
          </del>
        ) : (
          <span key={i}>{s.text}</span>
        ),
      )}
    </>
  );
}

export default function TextDiff({ t, ui }: ToolIslandProps<Messages>) {
  const [mode, setMode] = useState<Mode>('lines');
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
  const [ignoreCase, setIgnoreCase] = useState(false);
  return (
    <TextShell
      ui={ui}
      inputs={[
        { label: t.original, placeholder: t.placeholderA, example: t.exampleA, accept: 'text/*,.txt,.md,.json,.csv' },
        { label: t.changed, placeholder: t.placeholderB, example: t.exampleB, accept: 'text/*,.txt,.md,.json,.csv' },
      ]}
      outputLabel={t.differences}
      options={
        <>
          <Choices
            label={t.compareBy}
            value={mode}
            onChange={setMode}
            options={[
              { value: 'lines', label: t.lines },
              { value: 'words', label: t.words },
              { value: 'chars', label: t.chars },
            ]}
          />
          {mode === 'lines' && (
            <Check isSelected={ignoreWhitespace} onChange={setIgnoreWhitespace}>
              {t.ignoreWhitespace}
            </Check>
          )}
          <Check isSelected={ignoreCase} onChange={setIgnoreCase}>
            {t.ignoreCase}
          </Check>
        </>
      }
    >
      {([a = '', b = '']) => {
        if (!a && !b) return <div className="panel empty">{t.empty}</div>;
        const r = diffTexts(a, b, { mode, ignoreWhitespace, ignoreCase, locale: ui.tag });
        if (r.kind === 'timeout')
          return (
            <div className="panel">
              <p className="warn" role="alert">
                {t.tooBig}
              </p>
            </div>
          );
        const unit = mode === 'lines' ? t.unitLines : mode === 'words' ? t.unitWords : t.unitChars;
        return (
          <div className="panel">
            <div className="panel-head" aria-live="polite">
              {r.identical ? (
                <span className="status-ok">{t.identical}</span>
              ) : (
                <span>
                  <span className="sum-add">{formatMessage(ui.tag, unit, { count: r.added, sign: '+' })}</span>
                  {' · '}
                  <span className="sum-del">{formatMessage(ui.tag, unit, { count: r.removed, sign: '−' })}</span>
                </span>
              )}
              <Button className="btn btn-sm" isDisabled={r.identical} onPress={() => saveText(unifiedPatch(a, b, ['original.txt', 'changed.txt']), 'changes.diff', 'text/x-diff')}>
                <Icon name="download" />
                <span>{t.downloadPatch}</span>
              </Button>
            </div>
            {r.kind === 'rows' ? (
              <div className="diff" data-testid="diff" dir="auto">
                {r.rows.map((row, i) =>
                  'fold' in row ? (
                    <div className="diff-line" data-sign="⋯" key={i}>
                      <span className="field-hint">{formatMessage(ui.tag, t.folded, { count: row.fold })}</span>
                    </div>
                  ) : (
                    <div
                      key={i}
                      className={`diff-line ${row.sign === '+' ? 'diff-add' : row.sign === '-' ? 'diff-del' : ''}`}
                      data-sign={row.sign === '-' ? '−' : row.sign}
                    >
                      <span>
                        {row.sign !== ' ' && <span className="sr-only">{row.sign === '+' ? t.srAdded : t.srRemoved}</span>}
                        <Segs segs={row.segs} />
                        {row.segs.every((s) => s.text === '') && ' '}
                      </span>
                    </div>
                  ),
                )}
              </div>
            ) : (
              <p className="diff diff-inline" data-testid="diff" dir="auto">
                <Segs segs={r.segs} />
              </p>
            )}
          </div>
        );
      }}
    </TextShell>
  );
}
