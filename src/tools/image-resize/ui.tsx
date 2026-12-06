import { useMemo, useState } from 'react';
import { Check, Choices, NumberInput, Slider } from '../../components/controls';
import { Compare } from '../../components/Compare';
import { formatNumber } from '../../lib/format';
import type { ToolIslandProps } from '../../lib/registry';
import { WorkerError, createClient } from '../../lib/worker-rpc';
import { FileShell } from '../../shells/FileShell';
import type { Messages } from './i18n/en';
import { DEFAULTS, outputName, type FormatChoice, type ResizeOptions, type SizeMode } from './logic';
import manifest from './manifest';
import type { api } from './worker';

const worker = createClient<typeof api>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));

export default function ImageResize({ t, ui, targets }: ToolIslandProps<Messages>) {
  const [o, setO] = useState<ResizeOptions>(DEFAULTS);
  const set = <K extends keyof ResizeOptions>(k: K) => (v: ResizeOptions[K]) => setO((p) => ({ ...p, [k]: v }));
  const runKey = useMemo(() => JSON.stringify(o), [o]);
  const px = (n: number) => formatNumber(n, ui.tag);
  return (
    <FileShell
      ui={ui}
      mode="each"
      accept={manifest.accepts}
      acceptLabels={['JPEG', 'PNG', 'WebP', 'AVIF', 'GIF', 'BMP']}
      maxFileBytes={manifest.maxFileBytes}
      addLabel={t.add}
      dropLabel={t.drop}
      runLabel={t.run}
      zipName="resized-images.zip"
      targets={targets}
      runKey={runKey}
      options={() => (
        <>
          <Choices<SizeMode>
            label={t.size}
            value={o.mode}
            onChange={set('mode')}
            options={[
              { value: 'fit', label: t.fit },
              { value: 'percent', label: t.percent },
              { value: 'exact', label: t.exact },
            ]}
          />
          {o.mode === 'percent' && <Slider label={t.scale} value={o.percent} onChange={set('percent')} minValue={1} maxValue={200} locale={ui.tag} />}
          {o.mode !== 'percent' && (
            <div className="pair">
              <NumberInput label={o.mode === 'fit' ? t.maxWidth : t.width} value={o.width} onChange={set('width')} minValue={1} maxValue={30000} suffix={t.px} locale={ui.tag} />
              {!(o.mode === 'exact' && o.keepRatio) && (
                <NumberInput label={o.mode === 'fit' ? t.maxHeight : t.height} value={o.height} onChange={set('height')} minValue={1} maxValue={30000} suffix={t.px} locale={ui.tag} />
              )}
            </div>
          )}
          {o.mode === 'fit' && <p className="field-hint">{t.fitHint}</p>}
          {o.mode === 'exact' && (
            <Check isSelected={o.keepRatio} onChange={set('keepRatio')}>
              {t.keepRatio}
            </Check>
          )}
          <Choices<FormatChoice>
            label={t.format}
            value={o.format}
            onChange={set('format')}
            options={[
              { value: 'same', label: t.same },
              { value: 'jpeg', label: 'JPEG' },
              { value: 'webp', label: 'WebP' },
              { value: 'avif', label: 'AVIF' },
              { value: 'png', label: 'PNG' },
            ]}
          />
          {o.format !== 'png' && <Slider label={t.quality} value={o.quality} onChange={set('quality')} minValue={1} maxValue={100} locale={ui.tag} />}
        </>
      )}
      runEach={async (input, ctx) => {
        const r = await worker.call('resize', { blob: input.file, kind: input.kind, options: o }, { signal: ctx.signal, onProgress: ctx.progress });
        return [
          {
            name: outputName(input.file.name, r.format, r.size),
            blob: r.blob,
            kind: r.blob.type as typeof input.kind,
            note: `${px(r.from.width)}×${px(r.from.height)} → ${px(r.size.width)}×${px(r.size.height)}`,
          },
        ];
      }}
      errorMessage={(err) => {
        const code = err instanceof WorkerError && err.name === 'ImageError' ? (err.code ?? null) : null;
        return code === 'decode' || code === 'tooLarge' || code === 'encode' ? t.errors[code] : null;
      }}
      preview={(input, output) => <Compare before={input.file} after={output.blob} labels={{ before: ui.file.before, after: ui.file.after, hint: ui.file.compareHint }} />}
    />
  );
}
