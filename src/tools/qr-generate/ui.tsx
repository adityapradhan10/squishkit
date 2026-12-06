import { useMemo, useState } from 'react';
import { Button, FileTrigger } from 'react-aria-components';
import { ColorField } from '../../components/ColorField';
import { Check, Choices, NumberInput, TextArea, TextInput } from '../../components/controls';
import { Icon } from '../../components/Icon';
import { formatMessage } from '../../i18n/format';
import { contrast, hex, parseColor, type Color } from '../../lib/color';
import { saveBlob, saveText } from '../../lib/download';
import { formatNumber } from '../../lib/format';
import type { ToolIslandProps } from '../../lib/registry';
import type { Messages } from './i18n/en';
import {
  contactFields,
  darkAt,
  emailPayload,
  encode,
  levels,
  logoRect,
  MAX_BYTES,
  modes,
  modulePath,
  phonePayload,
  logoBox,
  toSvg,
  vcardPayload,
  wifiPayload,
  type Contact,
  type Level,
  type Logo,
  type Matrix,
  type Mode,
  type Wifi,
} from './logic';
import './styles.css';

const emptyContact: Contact = {
  first: '',
  last: '',
  org: '',
  title: '',
  phone: '',
  email: '',
  url: '',
  street: '',
  city: '',
  region: '',
  postcode: '',
  country: '',
  note: '',
};
const WHITE: Color = { mode: 'rgb', r: 1, g: 1, b: 1 };

interface LoadedLogo extends Logo {
  readonly image: HTMLImageElement;
}

function loadLogo(file: File): Promise<LoadedLogo | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onerror = () => resolve(null);
    reader.onload = () => {
      const href = String(reader.result);
      const image = new Image();
      image.onload = () =>
        resolve(
          image.naturalWidth > 0 && image.naturalHeight > 0 ? { href, aspect: image.naturalWidth / image.naturalHeight, image } : null,
        );
      image.onerror = () => resolve(null);
      image.src = href;
    };
    reader.readAsDataURL(file);
  });
}

/** Draws the code at whole pixels per module, so edges stay sharp. */
function renderPng(
  m: Matrix,
  opts: { fg: string; bg: string | null; margin: number; cell: number; logo: LoadedLogo | null },
): Promise<Blob | null> {
  const total = m.size + opts.margin * 2;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = total * opts.cell;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.resolve(null);
  if (opts.bg) {
    ctx.fillStyle = opts.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.fillStyle = opts.fg;
  for (let r = 0; r < m.size; r++)
    for (let c = 0; c < m.size; c++)
      if (darkAt(m, r, c, !!opts.logo)) ctx.fillRect((c + opts.margin) * opts.cell, (r + opts.margin) * opts.cell, opts.cell, opts.cell);
  if (opts.logo) {
    const rect = logoRect(m.size, opts.margin, opts.logo.aspect);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(opts.logo.image, rect.x * opts.cell, rect.y * opts.cell, rect.w * opts.cell, rect.h * opts.cell);
  }
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}

export default function QrGenerate({ t, ui }: ToolIslandProps<Messages>) {
  const [mode, setMode] = useState<Mode>('text');
  const [text, setText] = useState('https://example.com');
  const [wifi, setWifi] = useState<Wifi>({ ssid: '', password: '', security: 'WPA', hidden: false });
  const [contact, setContact] = useState<Contact>(emptyContact);
  const [email, setEmail] = useState({ to: '', subject: '', body: '' });
  const [phone, setPhone] = useState('');
  const [level, setLevel] = useState<Level>('M');
  const [fg, setFg] = useState('#000000');
  const [bg, setBg] = useState('#ffffff');
  const [transparent, setTransparent] = useState(false);
  const [margin, setMargin] = useState(4);
  const [pngSize, setPngSize] = useState(1024);
  const [logo, setLogo] = useState<LoadedLogo | null>(null);
  const [logoError, setLogoError] = useState(false);

  const payload =
    mode === 'text'
      ? text
      : mode === 'wifi'
        ? wifiPayload(wifi)
        : mode === 'contact'
          ? vcardPayload(contact)
          : mode === 'email'
            ? emailPayload(email)
            : phonePayload(phone);
  const effectiveLevel: Level = logo ? 'H' : level;
  const matrix = useMemo(() => encode(payload, effectiveLevel), [payload, effectiveLevel]);

  const fgColor = parseColor(fg);
  const bgColor = transparent ? null : parseColor(bg);
  const colorsOk = !!fgColor && (transparent || !!bgColor);
  const fgHex = fgColor ? hex(fgColor) : '#000000';
  const bgHex = bgColor ? hex(bgColor) : '#ffffff';
  const style = { fg: fgHex, bg: transparent ? 'transparent' : bgHex, margin };

  const warnings: string[] = [];
  if (fgColor && bgColor) {
    const ratio = contrast(fgColor, bgColor);
    if (contrast(fgColor, WHITE) < contrast(bgColor, WHITE)) warnings.push(t.warnInverted);
    if (ratio < 4)
      warnings.push(
        formatMessage(ui.tag, t.warnContrast, {
          ratio: `${formatNumber(Math.floor(ratio * 10) / 10, ui.tag, { maximumFractionDigits: 1 })}:1`,
        }),
      );
  }
  if (transparent) warnings.push(t.warnTransparent);
  if (margin < 4) warnings.push(t.warnMargin);

  const total = 'error' in matrix ? 0 : matrix.size + margin * 2;
  const cell = total ? Math.max(1, Math.round(pngSize / total)) : 1;

  const field = (k: keyof Wifi & ('ssid' | 'password')) => (v: string) => setWifi((w) => ({ ...w, [k]: v }));

  return (
    <div className="ws">
      <div className="ws-main">
        <section aria-labelledby="h-content">
          <h2 id="h-content" className="ws-h">
            {t.content}
          </h2>
          <div className="form">
            <Choices label={t.kind} value={mode} onChange={setMode} options={modes.map((m) => ({ value: m, label: t.modes[m] }))} />
            {mode === 'text' && <TextArea label={t.text} value={text} onChange={setText} rows={4} placeholder={t.textPlaceholder} />}
            {mode === 'wifi' && (
              <>
                <div className="pair">
                  <TextInput label={t.ssid} value={wifi.ssid} onChange={field('ssid')} />
                  {wifi.security !== 'nopass' && (
                    <TextInput label={t.password} value={wifi.password} onChange={field('password')} dir="ltr" />
                  )}
                </div>
                <Choices
                  label={t.security}
                  value={wifi.security}
                  onChange={(s) => setWifi((w) => ({ ...w, security: s }))}
                  options={(['WPA', 'WEP', 'nopass'] as const).map((s) => ({ value: s, label: t.securities[s] }))}
                />
                <Check isSelected={wifi.hidden} onChange={(h) => setWifi((w) => ({ ...w, hidden: h }))}>
                  {t.hidden}
                </Check>
              </>
            )}
            {mode === 'contact' && (
              <div className="pair">
                {contactFields.map((k) =>
                  k === 'note' ? (
                    <TextArea
                      key={k}
                      label={t.contact[k]}
                      value={contact[k]}
                      onChange={(v) => setContact((c) => ({ ...c, [k]: v }))}
                      rows={2}
                    />
                  ) : (
                    <TextInput key={k} label={t.contact[k]} value={contact[k]} onChange={(v) => setContact((c) => ({ ...c, [k]: v }))} />
                  ),
                )}
              </div>
            )}
            {mode === 'email' && (
              <>
                <div className="pair">
                  <TextInput label={t.emailTo} value={email.to} onChange={(v) => setEmail((e) => ({ ...e, to: v }))} dir="ltr" />
                  <TextInput label={t.subject} value={email.subject} onChange={(v) => setEmail((e) => ({ ...e, subject: v }))} />
                </div>
                <TextArea label={t.body} value={email.body} onChange={(v) => setEmail((e) => ({ ...e, body: v }))} rows={3} />
              </>
            )}
            {mode === 'phone' && <TextInput label={t.phone} hint={t.phoneHint} value={phone} onChange={setPhone} dir="ltr" />}
          </div>
        </section>

        <section aria-labelledby="h-qr">
          <h2 id="h-qr" className="ws-h">
            {t.result}
          </h2>
          {'error' in matrix ? (
            <div className="panel empty" role={matrix.error === 'tooLong' ? 'alert' : undefined}>
              {matrix.error === 'empty'
                ? t.empty
                : formatMessage(ui.tag, t.tooLong, {
                    bytes: formatNumber(matrix.bytes, ui.tag),
                    max: formatNumber(MAX_BYTES[effectiveLevel], ui.tag),
                  })}
            </div>
          ) : (
            <div className="qr-out">
              <svg
                className="qr-preview"
                viewBox={`0 0 ${total} ${total}`}
                shapeRendering="crispEdges"
                role="img"
                aria-label={t.preview}
                data-testid="qr"
                data-payload={payload}
              >
                {!transparent && <rect width={total} height={total} fill={bgHex} />}
                <path fill={fgHex} d={modulePath(matrix, margin, logo ? logoBox(matrix.size) : undefined)} />
                {logo &&
                  (() => {
                    const r = logoRect(matrix.size, margin, logo.aspect);
                    return <image href={logo.href} x={r.x} y={r.y} width={r.w} height={r.h} preserveAspectRatio="xMidYMid meet" />;
                  })()}
              </svg>
              <div className="qr-side">
                <p className="field-hint" data-testid="qr-info">
                  {formatMessage(ui.tag, t.info, {
                    version: formatNumber(matrix.version, ui.tag),
                    size: formatNumber(matrix.size, ui.tag),
                    bytes: matrix.bytes,
                  })}
                  <br />
                  {formatMessage(ui.tag, t.pngInfo, { px: formatNumber(total * cell, ui.tag) })}
                </p>
                {warnings.length > 0 && (
                  <ul className="warn-list">
                    {warnings.map((w) => (
                      <li key={w}>
                        <Icon name="alert" />
                        <span>{w}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="actions">
                  <Button
                    className="btn btn-act"
                    isDisabled={!colorsOk}
                    onPress={() => saveText(toSvg(matrix, style, logo ?? undefined), 'qr-code.svg', 'image/svg+xml')}
                  >
                    <Icon name="download" />
                    <span>{t.downloadSvg}</span>
                  </Button>
                  <Button
                    className="btn"
                    isDisabled={!colorsOk}
                    onPress={async () => {
                      const blob = await renderPng(matrix, { fg: fgHex, bg: transparent ? null : bgHex, margin, cell, logo });
                      if (blob) saveBlob(blob, 'qr-code.png');
                    }}
                  >
                    <Icon name="download" />
                    <span>{t.downloadPng}</span>
                  </Button>
                </div>
                <p className="field-hint">{t.testIt}</p>
                <details className="qr-payload">
                  <summary>{t.payload}</summary>
                  <pre className="code" dir="ltr">
                    {payload}
                  </pre>
                </details>
              </div>
            </div>
          )}
        </section>
      </div>
      <aside className="ws-side" aria-label={t.style}>
        <div className="ws-scroll">
          <section className="ws-sec" aria-labelledby="h-style">
            <h2 id="h-style" className="ws-sec-h">
              {t.style}
            </h2>
            <div className="form">
              <Choices
                label={t.level}
                hint={t.levelHint}
                value={effectiveLevel}
                onChange={setLevel}
                options={levels.map((l) => ({ value: l, label: t.levels[l], isDisabled: !!logo && l !== 'H' }))}
              />
              <div className="pair">
                <ColorField label={t.fg} value={fg} onChange={setFg} pickLabel={t.pick} error={fgColor ? null : t.badColor} />
                <div>
                  {!transparent && (
                    <ColorField label={t.bg} value={bg} onChange={setBg} pickLabel={t.pick} error={bgColor ? null : t.badColor} />
                  )}
                  <Check isSelected={transparent} onChange={setTransparent}>
                    {t.transparent}
                  </Check>
                </div>
              </div>
              <div className="pair">
                <NumberInput
                  label={t.margin}
                  hint={t.marginHint}
                  value={margin}
                  onChange={setMargin}
                  minValue={0}
                  maxValue={16}
                  step={1}
                  locale={ui.tag}
                />
                <NumberInput
                  label={t.pngSize}
                  value={pngSize}
                  onChange={setPngSize}
                  minValue={64}
                  maxValue={4096}
                  step={64}
                  locale={ui.tag}
                />
              </div>
              <div className="field">
                <span className="field-label">{t.logo}</span>
                <div className="actions">
                  <FileTrigger
                    acceptedFileTypes={['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']}
                    onSelect={async (files) => {
                      const f = files?.[0];
                      if (!f) return;
                      const l = await loadLogo(f);
                      setLogo(l);
                      setLogoError(!l);
                    }}
                  >
                    <Button className="btn btn-sm">
                      <Icon name="plus" />
                      <span>{t.addLogo}</span>
                    </Button>
                  </FileTrigger>
                  {logo && (
                    <>
                      <img className="logo-thumb" src={logo.href} alt="" />
                      <Button className="btn btn-sm btn-ghost" onPress={() => setLogo(null)}>
                        <Icon name="x" />
                        <span>{t.removeLogo}</span>
                      </Button>
                    </>
                  )}
                </div>
                <span className="field-hint">{t.logoHint}</span>
                {logoError && (
                  <p className="err-msg" role="alert">
                    {t.logoBad}
                  </p>
                )}
              </div>
            </div>
          </section>
        </div>
      </aside>
    </div>
  );
}
