import { useMemo, useState } from 'react';
import { Choices, Slider } from '../../components/controls';
import { Compare } from '../../components/Compare';
import type { ToolIslandProps } from '../../lib/registry';
import { WorkerError, createClient } from '../../lib/worker-rpc';
import { FileShell } from '../../shells/FileShell';
import type { Messages } from './i18n/en';
import { DEFAULTS, outputName, type FormatChoice } from './logic';
import type { api } from './worker';
import manifest from './manifest';

const worker = createClient<typeof api>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));

export default function ImageCompress({ t, ui, targets }: ToolIslandProps<Messages>) {
  const [format, setFormat] = useState<FormatChoice>(DEFAULTS.format);
  const [quality, setQuality] = useState(DEFAULTS.quality);
  const runKey = useMemo(() => `${format}:${quality}`, [format, quality]);
  return (
    <FileShell
      ui={ui}
      mode="each"
      accept={manifest.accepts}
      acceptLabels={['JPEG', 'PNG', 'WebP', 'AVIF']}
      maxFileBytes={manifest.maxFileBytes}
      addLabel={t.add}
      dropLabel={t.drop}
      runLabel={t.run}
      zipName="compressed-images.zip"
      targets={targets}
      showSavings
      runKey={runKey}
      options={() => (
        <>
          <Choices
            label={t.format}
            value={format}
            onChange={setFormat}
            options={[
              { value: 'same', label: t.same },
              { value: 'jpeg', label: 'JPEG' },
              { value: 'webp', label: 'WebP' },
              { value: 'avif', label: 'AVIF' },
              { value: 'png', label: 'PNG' },
            ]}
          />
          <p className="field-hint">{t.formatHint}</p>
          <Slider label={t.quality} value={quality} onChange={setQuality} minValue={1} maxValue={100} locale={ui.tag} />
          <p className="field-hint">{t.qualityHint}</p>
        </>
      )}
      runEach={async (input, ctx) => {
        const r = await worker.call('compress', { blob: input.file, kind: input.kind, format, quality }, { signal: ctx.signal, onProgress: ctx.progress });
        return [{ name: r.kept ? input.file.name : outputName(input.file.name, r.format), blob: r.blob, kind: r.blob.type as typeof input.kind, ...(r.kept && { note: t.kept }) }];
      }}
      errorMessage={(err) => {
        const code = err instanceof WorkerError && err.name === 'ImageError' ? (err.code ?? null) : null;
        return code === 'decode' || code === 'tooLarge' || code === 'encode' ? t.errors[code] : null;
      }}
      preview={(input, output) => <Compare before={input.file} after={output.blob} labels={{ before: ui.file.before, after: ui.file.after, hint: ui.file.compareHint }} />}
    />
  );
}
