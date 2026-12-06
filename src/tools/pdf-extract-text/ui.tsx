import { useEffect, useState } from 'react';
import { Check } from '../../components/controls';
import { OutputText } from '../../components/OutputText';
import { SendTo } from '../../components/SendTo';
import { formatMessage } from '../../i18n/format';
import { ViewError } from '../../lib/pdf/viewer';
import type { SendTarget, ToolIslandProps } from '../../lib/registry';
import { FileShell, type OutputFile } from '../../shells/FileShell';
import type { ShellStrings } from '../../lib/shell-strings';
import { extractPages, NoTextError } from './extract';
import type { Messages } from './i18n/en';
import { documentText, textName, type Options } from './logic';
import manifest from './manifest';

function TextPreview({ output, ui, label, targets }: { output: OutputFile; ui: ShellStrings; label: string; targets: readonly SendTarget[] }) {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    void output.blob.text().then((s) => live && setText(s));
    return () => {
      live = false;
    };
  }, [output]);
  if (text === null) return null;
  return (
    <>
      <OutputText ui={ui} value={text} label={label} fileName={output.name} type="text/plain" />
      <div className="step">
        <SendTo label={ui.sendTo} targets={targets} kind="text" items={() => [{ kind: 'text', text }]} />
      </div>
    </>
  );
}

export default function PdfExtractText({ t, ui, targets }: ToolIslandProps<Messages>) {
  const [options, setOptions] = useState<Options>({ paragraphs: false, pageMarkers: true });

  return (
    <FileShell
      ui={ui}
      mode="each"
      accept={manifest.accepts}
      acceptLabels={['PDF']}
      maxFileBytes={manifest.maxFileBytes}
      addLabel={t.add}
      dropLabel={t.drop}
      runLabel={t.run}
      zipName="pdf-text.zip"
      // The text goes to text tools from the preview; the .txt file itself isn't offered on.
      targets={[]}
      runKey={JSON.stringify(options)}
      options={() => (
        <div className="checks">
          <Check isSelected={options.pageMarkers} onChange={(v) => setOptions((o) => ({ ...o, pageMarkers: v }))}>
            {t.pageMarkers}
          </Check>
          <Check isSelected={options.paragraphs} onChange={(v) => setOptions((o) => ({ ...o, paragraphs: v }))}>
            {t.paragraphs}
          </Check>
        </div>
      )}
      runEach={async (input, ctx) => {
        const pages = await extractPages(input.file, ctx.signal, ctx.progress);
        const text = documentText(pages, options, (n) => formatMessage(ui.tag, t.pageMarker, { n }));
        const empty = pages.filter((p) => p === '').length;
        return [
          {
            name: textName(input.file.name),
            blob: new Blob([text], { type: 'text/plain;charset=utf-8' }),
            // FileKind has no plain text; the text itself is offered to text tools in the preview.
            kind: 'application/pdf',
            note: formatMessage(ui.tag, empty ? t.notePartial : t.note, { pages: pages.length, empty }),
          },
        ];
      }}
      preview={(_, output) => <TextPreview output={output} ui={ui} label={t.text} targets={targets} />}
      errorMessage={(err) => {
        if (err instanceof NoTextError) return t.errors.noText;
        if (err instanceof ViewError) return t.errors[err.code];
        return null;
      }}
      footer={<p className="field-hint step">{t.ocrNote}</p>}
    />
  );
}
