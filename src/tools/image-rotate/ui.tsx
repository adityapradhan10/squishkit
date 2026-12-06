import { useState } from 'react';
import { Button } from 'react-aria-components';
import { BlobImage, useObjectUrl } from '../../components/BlobImage';
import { Check, Choices, NumberInput, Slider } from '../../components/controls';
import { formatNumber } from '../../lib/format';
import { overPixelLimit } from '../../lib/image/dimensions';
import { jpegOrientation, jpegSize, setJpegOrientation } from '../../lib/image/jpeg';
import type { ToolIslandProps } from '../../lib/registry';
import { WorkerError, createClient } from '../../lib/worker-rpc';
import { FileShell } from '../../shells/FileShell';
import type { Messages } from './i18n/en';
import {
  canBeLossless,
  clampAngle,
  compose,
  DEFAULTS,
  flipH,
  flipV,
  outputName,
  previewTransform,
  rotateLeft,
  rotateRight,
  straighten,
  turnedSize,
  type Corners,
  type FormatChoice,
  type RotateOptions,
  type Turn,
} from './logic';
import manifest from './manifest';
import type { api } from './worker';
import './styles.css';

const worker = createClient<typeof api>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));

class LosslessError extends Error {}
class TooLargeError extends Error {}

export default function ImageRotate({ t, ui, targets }: ToolIslandProps<Messages>) {
  const [o, setO] = useState<RotateOptions>(DEFAULTS);
  // The preview follows the controls at once; Apply processes the images.
  const applied = o;
  const set =
    <K extends keyof RotateOptions>(k: K) =>
    (v: RotateOptions[K]) =>
      setO((p) => ({ ...p, [k]: v }));
  const turn = (f: (t: Turn) => Turn) => setO((p) => ({ ...p, turn: f(p.turn) }));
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
      zipName="rotated-images.zip"
      targets={targets}
      runKey={JSON.stringify(applied)}
      stage={(files) => {
        const first = files[0];
        return first ? <Preview key={first.id} file={first.file} o={o} label={t.preview} /> : null;
      }}
      options={(files) => {
        const jpeg = files.some((f) => f.kind === 'image/jpeg');
        return (
          <>
            <div className="actions">
              <Button className="btn btn-sm" onPress={() => turn(rotateLeft)}>
                {t.left}
              </Button>
              <Button className="btn btn-sm" onPress={() => turn(rotateRight)}>
                {t.right}
              </Button>
              <Button className="btn btn-sm" onPress={() => turn(flipH)}>
                {t.flipH}
              </Button>
              <Button className="btn btn-sm" onPress={() => turn(flipV)}>
                {t.flipV}
              </Button>
              <Button
                className="btn btn-sm btn-ghost"
                isDisabled={o.turn === 1 && o.angle === 0}
                onPress={() => setO((p) => ({ ...p, turn: 1, angle: 0 }))}
              >
                {t.reset}
              </Button>
            </div>
            <Slider
              label={t.straighten}
              value={o.angle}
              onChange={(v) => set('angle')(clampAngle(v))}
              minValue={-45}
              maxValue={45}
              step={0.1}
              locale={ui.tag}
            />
            <NumberInput
              label={t.angle}
              value={o.angle}
              onChange={(v) => set('angle')(clampAngle(v))}
              minValue={-45}
              maxValue={45}
              step={0.1}
              suffix="°"
              locale={ui.tag}
            />
            {o.angle !== 0 && (
              <Choices<Corners>
                label={t.corners}
                value={o.corners}
                onChange={set('corners')}
                options={[
                  { value: 'crop', label: t.crop },
                  { value: 'expand', label: t.expand },
                ]}
              />
            )}
            {o.angle !== 0 && <p className="field-hint">{o.corners === 'crop' ? t.cropHint : t.expandHint}</p>}
            {jpeg && (
              <>
                <Check isSelected={o.lossless} onChange={set('lossless')}>
                  {t.lossless}
                </Check>
                <p className="field-hint">
                  {o.lossless && (o.angle !== 0 || o.format === 'png' || o.format === 'webp') ? t.losslessOff : t.losslessHint}
                </p>
              </>
            )}
            <Choices<FormatChoice>
              label={t.format}
              value={o.format}
              onChange={set('format')}
              options={[
                { value: 'same', label: t.same },
                { value: 'png', label: 'PNG' },
                { value: 'jpeg', label: 'JPEG' },
                { value: 'webp', label: 'WebP' },
              ]}
            />
            {o.format !== 'png' && (
              <Slider label={t.quality} value={o.quality} onChange={set('quality')} minValue={1} maxValue={100} locale={ui.tag} />
            )}
          </>
        );
      }}
      runEach={async (input, ctx) => {
        const opts = applied;
        if (canBeLossless(input.kind, opts)) {
          // The data isn't re-encoded, so check here that it is a picture at all.
          if (await overPixelLimit(input.file, input.kind)) throw new TooLargeError();
          const ok = await createImageBitmap(input.file).then(
            (b) => (b.close(), true),
            () => false,
          );
          if (!ok) throw new LosslessError();
          const bytes = new Uint8Array(await input.file.arrayBuffer());
          const next = compose(opts.turn, jpegOrientation(bytes) as Turn);
          const out = setJpegOrientation(bytes, next);
          if (out) {
            const size = jpegSize(bytes);
            const shown = size && turnedSize(size.width, size.height, next);
            const note = shown ? `${px(shown.width)}×${px(shown.height)} · ${t.losslessNote}` : t.losslessNote;
            return [{ name: outputName(input.file.name, 'jpeg'), blob: new Blob([out], { type: 'image/jpeg' }), kind: 'image/jpeg', note }];
          }
        }
        const r = await worker.call(
          'rotate',
          { blob: input.file, kind: input.kind, options: opts },
          { signal: ctx.signal, onProgress: ctx.progress },
        );
        return [
          {
            name: outputName(input.file.name, r.format),
            blob: r.blob,
            kind: r.blob.type as typeof input.kind,
            note: `${px(r.width)}×${px(r.height)}`,
          },
        ];
      }}
      errorMessage={(err) => {
        if (err instanceof LosslessError) return t.errors.decode;
        if (err instanceof TooLargeError) return t.errors.tooLarge;
        const code = err instanceof WorkerError && err.name === 'ImageError' ? (err.code ?? null) : null;
        return code === 'decode' || code === 'tooLarge' || code === 'encode' ? t.errors[code] : null;
      }}
      preview={(_input, output) => <BlobImage blob={output.blob} alt={t.resultAlt} />}
    />
  );
}

/** Live preview of the first image: CSS does the turning, so it follows the controls instantly. */
function Preview(p: { file: File; o: RotateOptions; label: string }) {
  const url = useObjectUrl(p.file);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const turned = size ? turnedSize(size.w, size.h, p.o.turn) : null;
  const out = turned ? straighten(turned.width, turned.height, p.o.angle, p.o.corners) : null;
  return (
    <figure
      className="rot-stage"
      dir="ltr"
      aria-label={p.label}
      style={
        out
          ? { aspectRatio: `${out.width} / ${out.height}`, inlineSize: `min(100%, 48rem, calc((100dvh - 16rem) * ${out.width / out.height}))` }
          : undefined
      }
    >
      {url && (
        <img
          src={url}
          alt=""
          onLoad={(e) => setSize({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
          style={
            size && out
              ? { inlineSize: `${(size.w / out.width) * 100}%`, transform: previewTransform(p.o.turn, p.o.angle) }
              : { visibility: 'hidden' }
          }
        />
      )}
      {p.o.angle !== 0 && <span className="thirds" aria-hidden="true" />}
    </figure>
  );
}
