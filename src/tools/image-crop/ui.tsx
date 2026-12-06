import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Button } from 'react-aria-components';
import { BlobImage, useObjectUrl } from '../../components/BlobImage';
import { Choices, NumberInput, Select, Slider } from '../../components/controls';
import { formatNumber } from '../../lib/format';
import type { ToolIslandProps } from '../../lib/registry';
import { WorkerError, createClient } from '../../lib/worker-rpc';
import { FileShell } from '../../shells/FileShell';
import type { Messages } from './i18n/en';
import {
  aspects,
  DEFAULTS,
  drag,
  fullRect,
  largest,
  nudge,
  outputName,
  ratioOf,
  reshape,
  targetFormat,
  withField,
  type Aspect,
  type CropOptions,
  type FormatChoice,
  type Handle,
  type Rect,
  type Shape,
} from './logic';
import manifest from './manifest';
import type { api } from './worker';
import './styles.css';

const worker = createClient<typeof api>(() => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }));

/** The crop for the current image: its displayed size and the chosen rectangle (null = whole image). */
interface Crop {
  readonly id: string;
  readonly W: number;
  readonly H: number;
  readonly rect: Rect | null;
}

const HANDLES: readonly Handle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'];

export default function ImageCrop({ t, ui, targets }: ToolIslandProps<Messages>) {
  const [o, setO] = useState<CropOptions>(DEFAULTS);
  const [crop, setCrop] = useState<Crop | null>(null);
  // Any change to the box or the options marks the last result as out of date; Crop applies them.
  const runKey = JSON.stringify([o, crop?.rect ?? null]);
  const px = (n: number) => formatNumber(n, ui.tag);

  const ratio = crop ? ratioOf(o.aspect, crop.W, crop.H) : null;
  const setRect = (rect: Rect) => setCrop((c) => (c ? { ...c, rect } : c));
  const setAspect = (aspect: Aspect, shape = o.shape) => {
    setO((p) => ({ ...p, aspect, shape }));
    if (crop) {
      const r = ratioOf(aspect, crop.W, crop.H);
      if (r) setRect(reshape(crop.rect ?? fullRect(crop.W, crop.H), r, crop.W, crop.H));
    }
  };

  return (
    <FileShell
      ui={ui}
      mode="each"
      multiple={false}
      accept={manifest.accepts}
      acceptLabels={['JPEG', 'PNG', 'WebP', 'AVIF', 'GIF', 'BMP']}
      maxFileBytes={manifest.maxFileBytes}
      addLabel={t.add}
      dropLabel={t.drop}
      runLabel={t.run}
      zipName="cropped-images.zip"
      targets={targets}
      runKey={runKey}
      stage={(files) => {
        const f = files[0];
        if (!f) return null;
        return (
          <CropEditor
            key={f.id}
            file={f.file}
            crop={crop?.id === f.id ? crop : null}
            ratio={ratio}
            shape={o.shape}
            radius={o.radius}
            labels={{ editor: t.editor, hint: t.editorHint, failed: t.loadFailed }}
            onLoad={(W, H) => {
              const rr = ratioOf(o.aspect, W, H);
              setCrop({ id: f.id, W, H, rect: rr ? largest(rr, W, H) : null });
            }}
            onChange={setRect}
          />
        );
      }}
      options={(files) => {
        const f = files[0];
        if (!f) return null;
        const c = crop?.id === f.id ? crop : null;
        const r = c ? (c.rect ?? fullRect(c.W, c.H)) : null;
        const field = (k: keyof Rect) => (v: number) => c && r && setRect(withField(r, k, v, ratio, c.W, c.H));
        return (
          <>
            {c && r && (
              <>
                <div className="pair">
                  <NumberInput
                    label={t.x}
                    value={r.x}
                    onChange={field('x')}
                    minValue={0}
                    maxValue={c.W - 1}
                    suffix={t.px}
                    locale={ui.tag}
                  />
                  <NumberInput
                    label={t.y}
                    value={r.y}
                    onChange={field('y')}
                    minValue={0}
                    maxValue={c.H - 1}
                    suffix={t.px}
                    locale={ui.tag}
                  />
                </div>
                <div className="pair">
                  <NumberInput
                    label={t.width}
                    value={r.w}
                    onChange={field('w')}
                    minValue={1}
                    maxValue={c.W}
                    suffix={t.px}
                    locale={ui.tag}
                  />
                  <NumberInput
                    label={t.height}
                    value={r.h}
                    onChange={field('h')}
                    minValue={1}
                    maxValue={c.H}
                    suffix={t.px}
                    locale={ui.tag}
                  />
                </div>
                <div className="actions">
                  <Button className="btn btn-sm" onPress={() => setRect(largest(ratio, c.W, c.H))}>
                    {t.reset}
                  </Button>
                  <span className="field-hint">{`${px(c.W)}×${px(c.H)} ${t.px}`}</span>
                </div>
              </>
            )}
            <Select<Aspect>
              label={t.aspect}
              value={o.aspect}
              onChange={(a) => setAspect(a)}
              options={aspects.map((a) => ({ value: a, label: a === 'free' ? t.free : a === 'original' ? t.original : a }))}
            />
            <Choices<Shape>
              label={t.shape}
              value={o.shape}
              onChange={(shape) => (shape === 'circle' && o.aspect === 'free' ? setAspect('1:1', shape) : setO((p) => ({ ...p, shape })))}
              options={[
                { value: 'rect', label: t.rect },
                { value: 'rounded', label: t.rounded },
                { value: 'circle', label: t.circle },
              ]}
            />
            {o.shape === 'rounded' && (
              <Slider
                label={t.radius}
                value={o.radius}
                onChange={(radius) => setO((p) => ({ ...p, radius }))}
                minValue={1}
                maxValue={50}
                locale={ui.tag}
              />
            )}
            {o.shape !== 'rect' && <p className="field-hint">{t.shapeHint}</p>}
            <Choices<FormatChoice>
              label={t.format}
              value={o.format}
              onChange={(format) => setO((p) => ({ ...p, format }))}
              options={[
                { value: 'same', label: t.same },
                { value: 'png', label: 'PNG' },
                { value: 'jpeg', label: 'JPEG', isDisabled: o.shape !== 'rect' },
                { value: 'webp', label: 'WebP' },
              ]}
            />
            {targetFormat(f.kind, o.format, o.shape) !== 'png' && (
              <Slider
                label={t.quality}
                value={o.quality}
                onChange={(quality) => setO((p) => ({ ...p, quality }))}
                minValue={1}
                maxValue={100}
                locale={ui.tag}
              />
            )}
          </>
        );
      }}
      runEach={async (input, ctx) => {
        const c = crop?.id === input.id ? crop : null;
        const r = await worker.call(
          'crop',
          { blob: input.file, kind: input.kind, rect: c?.rect ?? null, viewW: c?.W ?? 0, viewH: c?.H ?? 0, options: o },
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
        const code = err instanceof WorkerError && err.name === 'ImageError' ? (err.code ?? null) : null;
        return code === 'decode' || code === 'tooLarge' || code === 'encode' ? t.errors[code] : null;
      }}
      preview={(_input, output) => <BlobImage blob={output.blob} alt={t.resultAlt} />}
    />
  );
}

function CropEditor(p: {
  file: File;
  crop: Crop | null;
  ratio: number | null;
  shape: Shape;
  radius: number;
  labels: { editor: string; hint: string; failed: string };
  onLoad: (W: number, H: number) => void;
  onChange: (r: Rect) => void;
}) {
  const url = useObjectUrl(p.file);
  const stage = useRef<HTMLDivElement>(null);
  const dragging = useRef<{ handle: Handle; start: Rect; x: number; y: number; scale: number } | null>(null);
  const [failed, setFailed] = useState(false);
  const { crop } = p;
  const r = crop ? (crop.rect ?? fullRect(crop.W, crop.H)) : null;

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (!crop || !r || !stage.current || e.button !== 0) return;
    const el = e.target as HTMLElement;
    const box = stage.current.getBoundingClientRect();
    const scale = crop.W / box.width;
    let handle = el.dataset['h'] as Handle | undefined;
    let start = r;
    if (!handle) {
      if (el.closest('.crop-box')) handle = 'move';
      else {
        // Pressing outside the box starts a new crop from that point.
        handle = 'se';
        start = { x: Math.round((e.clientX - box.left) * scale), y: Math.round((e.clientY - box.top) * scale), w: 1, h: 1 };
      }
    }
    e.preventDefault();
    stage.current.setPointerCapture(e.pointerId);
    stage.current.querySelector<HTMLElement>('.crop-box')?.focus({ preventScroll: true });
    dragging.current = { handle, start, x: e.clientX, y: e.clientY, scale };
    if (start !== r) p.onChange(drag(start, 'se', 0, 0, p.ratio, crop.W, crop.H));
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const d = dragging.current;
    if (!d || !crop) return;
    p.onChange(drag(d.start, d.handle, (e.clientX - d.x) * d.scale, (e.clientY - d.y) * d.scale, p.ratio, crop.W, crop.H));
  };
  const up = () => {
    dragging.current = null;
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!crop || !r) return;
    const next = nudge(r, e.key, e.shiftKey, p.ratio, crop.W, crop.H);
    if (next) {
      e.preventDefault();
      p.onChange(next);
    }
  };

  if (failed) return <p className="err-msg">{p.labels.failed}</p>;
  // Rounded corners as percentages of the box, so they match the output at any display size.
  const rad = r ? (Math.min(r.w, r.h) * p.radius) / 100 : 0;
  return (
    <div className="field">
      <div className="crop-wrap">
        <div className="crop-stage" dir="ltr" ref={stage} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
          {url && (
            <img
              src={url}
              alt=""
              draggable={false}
              onLoad={(e) => p.onLoad(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight)}
              onError={() => setFailed(true)}
            />
          )}
          {crop && r && (
            <div
              className="crop-box"
              role="group"
              tabIndex={0}
              aria-label={p.labels.editor}
              aria-describedby="crop-hint"
              onKeyDown={key}
              style={{
                insetInlineStart: `${(r.x / crop.W) * 100}%`,
                insetBlockStart: `${(r.y / crop.H) * 100}%`,
                inlineSize: `${(r.w / crop.W) * 100}%`,
                blockSize: `${(r.h / crop.H) * 100}%`,
                borderRadius:
                  p.shape === 'circle' ? '50%' : p.shape === 'rounded' ? `${(rad / r.w) * 100}% / ${(rad / r.h) * 100}%` : undefined,
              }}
            >
              <span className="thirds" aria-hidden="true" />
              {HANDLES.map((h) => (
                <span key={h} className="crop-h" data-h={h} aria-hidden="true" />
              ))}
            </div>
          )}
        </div>
      </div>
      <span id="crop-hint" className="field-hint">
        {p.labels.hint}
      </span>
    </div>
  );
}
