import { useState } from 'react';
import { Choices, Select } from '../../components/controls';
import { formatMessage } from '../../i18n/format';
import { formatNumber } from '../../lib/format';
import type { ToolIslandProps } from '../../lib/registry';
import { pdfWorker as worker } from '../../lib/pdf/client';
import { WorkerError } from '../../lib/worker-rpc';
import { FileShell } from '../../shells/FileShell';
import type { Messages } from './i18n/en';
import { margins, outputName, pageSizeIds, type Margin, type Options, type Orientation, type PageSize } from './logic';
import manifest from './manifest';


export default function ImagesToPdf({ t, ui, targets }: ToolIslandProps<Messages>) {
  const [options, setOptions] = useState<Options>({ size: 'a4', orientation: 'auto', margin: 'small' });
  const set = <K extends keyof Options>(k: K, v: Options[K]) => setOptions((o) => ({ ...o, [k]: v }));

  return (
    <FileShell
      ui={ui}
      mode="all"
      accept={manifest.accepts}
      acceptLabels={['JPEG', 'PNG', 'WebP', 'AVIF', 'GIF', 'BMP']}
      maxFileBytes={manifest.maxFileBytes}
      addLabel={t.add}
      dropLabel={t.drop}
      runLabel={t.run}
      runKey={JSON.stringify(options)}
      zipName="images-pdf.zip"
      targets={targets}
      options={() => (
        <>
          <p className="field-hint">{t.orderHint}</p>
          <div className="pair">
            <Select label={t.pageSize} value={options.size} onChange={(v: PageSize) => set('size', v)} options={pageSizeIds.map((s) => ({ value: s, label: t.sizes[s] }))} {...(options.size === 'image' && { hint: t.imageSizeHint })} />
          </div>
          {options.size !== 'image' && (
            <Choices
              label={t.orientation}
              value={options.orientation}
              onChange={(v: Orientation) => set('orientation', v)}
              options={(['auto', 'portrait', 'landscape'] as const).map((o) => ({ value: o, label: t.orientations[o] }))}
            />
          )}
          <Choices label={t.margin} value={options.margin} onChange={(v: Margin) => set('margin', v)} options={(Object.keys(margins) as Margin[]).map((m) => ({ value: m, label: t.margins[m] }))} />
        </>
      )}
      runAll={async (inputs, ctx) => {
        const blob = await worker.call('fromImages', { files: inputs.map((i) => i.file), kinds: inputs.map((i) => i.kind), options }, { signal: ctx.signal, onProgress: ctx.progress });
        return [{ name: outputName(inputs.map((i) => i.file.name)), blob, kind: 'application/pdf' }];
      }}
      errorMessage={(err) => {
        if (!(err instanceof WorkerError) || err.name !== 'ImageToPdfError') return null;
        const index = err.detail?.['index'];
        const code = err.code === 'decode' || err.code === 'tooLarge' ? err.code : null;
        return code && typeof index === 'number' ? formatMessage(ui.tag, t.errors[code], { n: formatNumber(index + 1, ui.tag) }) : null;
      }}
    />
  );
}
