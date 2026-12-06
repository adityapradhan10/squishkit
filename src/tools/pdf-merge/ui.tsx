import type { ToolIslandProps } from '../../lib/registry';
import { pdfWorker as worker } from '../../lib/pdf/client';
import { WorkerError } from '../../lib/worker-rpc';
import { FileShell } from '../../shells/FileShell';
import type { Messages } from './i18n/en';
import { mergedName } from './logic';
import manifest from './manifest';


export default function PdfMerge({ t, ui, targets }: ToolIslandProps<Messages>) {
  return (
    <FileShell
      ui={ui}
      mode="all"
      accept={manifest.accepts}
      acceptLabels={['PDF']}
      maxFileBytes={manifest.maxFileBytes}
      addLabel={t.add}
      dropLabel={t.drop}
      runLabel={t.run}
      zipName="merged.zip"
      targets={targets}
      options={(files) => <p className="field-hint">{files.length < 2 ? t.addMore : t.orderHint}</p>}
      runAll={async (inputs, ctx) => {
        const blob = await worker.call('merge', { files: inputs.map((i) => i.file) }, { signal: ctx.signal, onProgress: ctx.progress });
        return [{ name: mergedName(inputs.map((i) => i.file.name)), blob, kind: 'application/pdf' }];
      }}
      errorMessage={(err) => {
        const code = err instanceof WorkerError && err.name === 'PdfError' ? (err.code ?? null) : null;
        return code === 'encrypted' || code === 'corrupt' || code === 'empty' ? t.errors[code] : null;
      }}
    />
  );
}
