import { useState } from 'react';
import { Button } from 'react-aria-components';
import { Choices, NumberInput, TextInput } from '../../components/controls';
import { PdfThumbs } from '../../components/PdfThumbs';
import { formatMessage } from '../../i18n/format';
import type { ToolIslandProps } from '../../lib/registry';
import { pdfWorker as worker } from '../../lib/pdf/client';
import { WorkerError } from '../../lib/worker-rpc';
import { FileShell, type InputFile } from '../../shells/FileShell';
import type { Messages } from './i18n/en';
import { formatPages, groupsFor, outputNames, parsePages, togglePage, type SplitMode } from './logic';
import manifest from './manifest';


class NoPagesError extends Error {}

export default function PdfSplit({ t, ui, targets }: ToolIslandProps<Messages>) {
  const [mode, setMode] = useState<SplitMode>('extract');
  const [chunk, setChunk] = useState(2);
  const [loaded, setLoaded] = useState<{ id: string; total: number } | null>(null);
  const [text, setText] = useState('');
  const [anchor, setAnchor] = useState<number | null>(null);

  const totalFor = (input: InputFile | undefined) => (input && loaded?.id === input.id ? loaded.total : 0);
  const parsed = (input: InputFile | undefined) => parsePages(text, totalFor(input));

  const options = (files: readonly InputFile[]) => {
    const input = files[0];
    if (!input) return null;
    const total = totalFor(input);
    const { pages, error } = parsed(input);
    const errorText = error && formatMessage(ui.tag, t.rangeErrors[error.code], { token: error.token, total });
    return (
      <>
        <Choices<SplitMode>
          label={t.mode}
          value={mode}
          onChange={setMode}
          options={[
            { value: 'extract', label: t.extract },
            { value: 'each', label: t.each },
            { value: 'chunks', label: t.chunks },
          ]}
        />
        {mode === 'chunks' ? (
          <NumberInput label={t.chunk} value={chunk} onChange={setChunk} minValue={1} maxValue={Math.max(1, total)} locale={ui.tag} />
        ) : (
          <>
            <TextInput label={t.pages} hint={t.pagesHint} value={text} onChange={setText} error={errorText} dir="ltr" />
            <div className="thumb-actions">
              <span className="field-hint" aria-live="polite">
                {formatMessage(ui.tag, t.selectedCount, { count: pages.length })}
              </span>
              <Button className="btn btn-sm" isDisabled={!total} onPress={() => setText(total ? `1-${total}` : '')}>
                {t.all}
              </Button>
              <Button className="btn btn-sm btn-ghost" onPress={() => setText('')}>
                {t.none}
              </Button>
            </div>
          </>
        )}
      </>
    );
  };

  const stage = (files: readonly InputFile[]) => {
    const input = files[0];
    if (!input) return null;
    const { pages } = parsed(input);
    const selected = new Set(pages);
    return (
      <PdfThumbs
        key={input.id}
        file={input.file}
        tag={ui.tag}
        labels={t.thumbs}
        {...(mode !== 'chunks' && {
          selected,
          onToggle: (i: number, range: boolean) => {
            setText(formatPages(togglePage([...selected], i, range, anchor)));
            setAnchor(i);
          },
        })}
        onLoad={(n) => {
          setLoaded({ id: input.id, total: n });
          setText(`1-${n}`);
          setAnchor(null);
        }}
      />
    );
  };

  return (
    <FileShell
      ui={ui}
      mode="all"
      multiple={false}
      accept={manifest.accepts}
      acceptLabels={['PDF']}
      maxFileBytes={manifest.maxFileBytes}
      addLabel={t.add}
      dropLabel={t.drop}
      runLabel={t.run}
      zipName="split-pdf.zip"
      targets={targets}
      runKey={JSON.stringify([mode, text, chunk])}
      options={options}
      stage={stage}
      runAll={async (inputs, ctx) => {
        const input = inputs[0]!;
        const { pages, error } = parsed(input);
        const groups = groupsFor(mode, pages, totalFor(input), chunk);
        if (error || !groups.length) throw new NoPagesError();
        const blobs = await worker.call('split', { file: input.file, groups }, { signal: ctx.signal, onProgress: ctx.progress });
        const names = outputNames(input.file.name, mode, groups);
        return blobs.map((blob, i) => ({ name: names[i]!, blob, kind: 'application/pdf' as const }));
      }}
      errorMessage={(err) => {
        if (err instanceof NoPagesError) return t.errors.noPages;
        const code = err instanceof WorkerError && err.name === 'PdfError' ? (err.code ?? null) : null;
        return code === 'encrypted' || code === 'corrupt' || code === 'empty' ? t.errors[code] : null;
      }}
    />
  );
}
