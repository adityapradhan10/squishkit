import type { Page } from '@playwright/test';
import { unzipSync } from 'fflate';
import { ALL_FORMATS, BufferSource, Input } from 'mediabunny';
import { readFileSync } from 'node:fs';
import { expect, runTool, test } from '../../../e2e/fixtures';

type File = { name: string; mimeType: string; buffer: Buffer };
const fixture = (name: string) => new URL(`./fixtures/${name}`, import.meta.url).pathname;
const picker = (page: Page) => page.locator('input[type="file"]').first();
/** A file's line in the work area: its details and what happens to it. */
const line = (page: Page, name: string) => page.locator('.ac-file', { hasText: name });
/** A file's line in the panel: its progress, result and buttons. */
const row = (page: Page, name: string) => page.locator('.ws-side .file', { hasText: name });
const option = (page: Page, name: string) => page.getByRole('radio', { name, exact: true });
const pick = (page: Page, name: string) => page.locator('label.choice', { hasText: name }).click();

async function open(page: Page, ...files: (File | string)[]) {
  // A name stands for that fixture.
  const list = files.map((f) => (typeof f === 'string' ? { name: f, mimeType: '', buffer: readFileSync(fixture(f)) } : f));
  await page.goto('/en/audio-convert/');
  await picker(page).setInputFiles(list);
  for (const f of list) await expect(line(page, f.name).locator('.ac-facts')).toBeVisible({ timeout: 30_000 });
}

/** Reads a result back with Mediabunny (here in Node, not in the page). */
async function inspect(bytes: Uint8Array) {
  const input = new Input({ source: new BufferSource(bytes), formats: ALL_FORMATS });
  const audio = (await input.getPrimaryAudioTrack())!;
  const { title, artist, album, images } = await input.getMetadataTags();
  return {
    mime: (await input.getFormat()).mimeType,
    tracks: (await input.getTracks()).length,
    codec: await audio.getCodec(),
    channels: await audio.getNumberOfChannels(),
    rate: await audio.getSampleRate(),
    duration: await input.computeDuration(),
    tags: { title, artist, album, cover: images?.[0]?.mimeType },
  };
}

async function download(page: Page, button: ReturnType<Page['locator']>) {
  const wait = page.waitForEvent('download');
  await button.click();
  const file = await wait;
  return { name: file.suggestedFilename(), bytes: new Uint8Array(readFileSync((await file.path())!)) };
}

async function convert(page: Page, name: string) {
  await runTool(page, 120_000);
  const { name: saved, bytes } = await download(page, row(page, name).getByRole('button', { name: 'Download' }));
  return { saved, bytes, ...(await inspect(bytes)) };
}

const TAGS = { title: 'ভোরের গান', artist: 'Ana Ruiz', album: 'Mañana', cover: 'image/png' };

/** A WAV file of `bits`-bit noise (the same every time), which a lossless format has to give back exactly. */
function noise(bits: 16 | 24, name: string) {
  const size = bits / 8;
  const data = Buffer.alloc(4800 * 2 * size);
  let seed = 7;
  for (let i = 0; i < data.length; i += size) {
    seed = (seed * 1_103_515_245 + 12_345) % 2 ** 31;
    data.writeIntLE((seed % 2 ** bits) - 2 ** (bits - 1), i, size);
  }
  const head = Buffer.alloc(44);
  head.write('RIFF', 0, 'latin1');
  head.writeUInt32LE(36 + data.length, 4);
  head.write('WAVEfmt ', 8, 'latin1');
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20);
  head.writeUInt16LE(2, 22);
  head.writeUInt32LE(48_000, 24);
  head.writeUInt32LE(48_000 * 2 * size, 28);
  head.writeUInt16LE(2 * size, 32);
  head.writeUInt16LE(bits, 34);
  head.write('data', 36, 'latin1');
  head.writeUInt32LE(data.length, 40);
  return { data, file: { name, mimeType: 'audio/wav', buffer: Buffer.concat([head, data]) } };
}

/** Every kind of file to every format. What a browser can't do must be said, and nothing else may be off. */
const FILES = [
  ['tagged.m4a', 'M4A (AAC)', 2, 44_100, 1],
  ['voice.m4a', 'M4A (AAC)', 1, 16_000, 1],
  ['tagged.mp3', 'MP3', 2, 44_100, 1],
  ['plain.mp3', 'MP3', 1, 22_050, 1],
  ['song.flac', 'FLAC', 2, 44_100, 0.25],
  ['sound.wav', 'WAV (PCM)', 1, 32_000, 0.5],
  ['voice.opus', 'Ogg (Opus)', 1, 48_000, 1],
  ['music.ogg', 'Ogg (Vorbis)', 2, 44_100, 1],
  ['raw.aac', 'AAC', 1, 44_100, 1],
  ['clip.mp4', 'MP4 (AAC)', 1, 44_100, 0.5],
] as const;
const FORMATS = [
  ['MP3', 'mp3', 'audio/mpeg', /^mp3$/, (rate: number) => rate],
  ['WAV', 'wav', 'audio/wav', /^pcm-s16$/, (rate: number) => rate],
  ['FLAC', 'flac', 'audio/flac', /^flac$/, (rate: number) => rate],
  ['Opus', 'opus', 'application/ogg', /^opus$/, () => 48_000],
  ['AAC (M4A)', 'm4a', 'video/mp4', /^aac$/, (rate: number) => (rate === 44_100 ? 44_100 : 48_000)],
] as const;

for (const [name, label, channels, rate, seconds] of FILES) {
  test(`audio-convert: ${name} to every format this browser can make, with a reason for the others`, async ({
    page,
    browserName,
  }, info) => {
    test.setTimeout(120_000);
    await open(page, name);
    await expect(line(page, name)).toContainText(label);
    await expect(line(page, name)).toContainText(`${rate.toLocaleString('en')} Hz`);
    for (const [format, ext, mime, codec, rateOf] of FORMATS) {
      if (format !== 'MP3') {
        if (await option(page, format).isDisabled()) {
          await expect(
            page.locator('.ac-group .field-hint', { hasText: format }).filter({ hasText: /This browser can’t (decode|make)/ }),
          ).toBeVisible();
          info.annotations.push({ type: 'off', description: `${name} → ${format}` });
          continue;
        }
        await pick(page, format);
        await expect(option(page, format)).toBeChecked();
      }
      const outcome = await line(page, name).locator('p').innerText();
      if (outcome.includes('can’t')) {
        await expect(page.locator('.ws-act button:has(kbd)')).toBeDisabled();
        info.annotations.push({ type: 'off', description: `${name} → ${format}` });
        continue;
      }
      const after = await convert(page, name);
      const encoded = outcome.startsWith('Converted');
      expect(after, format).toMatchObject({
        mime,
        codec: expect.stringMatching(codec),
        tracks: 1,
        channels,
        rate: encoded ? rateOf(rate) : rate,
      });
      expect(Math.abs(after.duration - seconds), `${format} lasts ${after.duration} s`).toBeLessThan(0.12);
      // Firefox renames a downloaded Ogg file's extension to .ogx whatever the page asks for.
      expect(after.saved).toBe(name.replace(/\.\w+$/, `.${browserName === 'firefox' && ext === 'opus' ? 'ogx' : ext}`));
      if (name.startsWith('tagged')) expect(after.tags, format).toEqual(TAGS);
      info.annotations.push({ type: encoded ? 'encoded' : 'copied', description: `${name} → ${format}` });
    }
  });
}

test('audio-convert: many files at once, one damaged, with non-Latin names, to a ZIP @mobile', async ({ page }) => {
  const named = (name: string, from: string) => ({ name, mimeType: '', buffer: readFileSync(fixture(from)) });
  await page.goto('/en/audio-convert/');
  await picker(page).setInputFiles([
    named('গান.wav', 'sound.wav'),
    named('песня.wav', 'surround.wav'),
    named('गाना.mp3', 'tagged.mp3'),
    named('bad.mp3', 'corrupt.mp3'),
  ]);
  await expect(line(page, 'bad.mp3').getByRole('alert')).toContainText('couldn’t be read as audio');
  await expect(line(page, 'गाना.mp3')).toContainText('Already MP3, so it stays as it is');
  await expect(line(page, 'песня.wav')).toContainText('6 channels');
  await expect(page.getByText('Surround sound is mixed down to stereo.')).toBeVisible();
  await runTool(page);
  await expect(row(page, 'bad.mp3').getByRole('alert')).toContainText('couldn’t be read as audio');
  const zip = await download(page, page.locator('.ws-act').getByRole('button', { name: 'Download all' }));
  const files = unzipSync(zip.bytes);
  expect(Object.keys(files).sort()).toEqual(['गाना.mp3', 'গান.mp3', 'песня.mp3'].sort());
  expect(await inspect(files['গান.mp3']!)).toMatchObject({ codec: 'mp3', channels: 1, rate: 32_000 });
  expect(await inspect(files['песня.mp3']!)).toMatchObject({ codec: 'mp3', channels: 2, rate: 48_000 });
  expect(Buffer.from(files['गाना.mp3']!).equals(readFileSync(fixture('tagged.mp3')))).toBe(true);
});

for (const bits of [16, 24] as const) {
  test(`audio-convert: ${bits}-bit sound survives WAV to FLAC and back exactly`, async ({ page }, info) => {
    const { data, file } = noise(bits, 'noise.wav');
    await open(page, file);
    await expect(line(page, 'noise.wav')).toContainText(`${bits}-bit`);
    await pick(page, 'FLAC');
    const flac = await convert(page, 'noise.wav');
    expect(flac).toMatchObject({ codec: 'flac', channels: 2, rate: 48_000 });
    await open(page, { name: 'noise.flac', mimeType: 'audio/flac', buffer: Buffer.from(flac.bytes) });
    await expect(line(page, 'noise.flac')).toContainText(`${bits}-bit`);
    if (await option(page, 'WAV').isDisabled()) {
      info.annotations.push({ type: 'off', description: 'FLAC can’t be decoded in this browser' });
      return;
    }
    await pick(page, 'WAV');
    const back = await convert(page, 'noise.flac');
    expect(back.codec).toBe(`pcm-s${bits}`);
    expect(Buffer.from(back.bytes).subarray(-data.length).equals(data)).toBe(true);
  });
}

test('audio-convert: the encoders load only when they are needed', async ({ page, browserName }) => {
  // Firefox doesn't report requests made by a worker to the page.
  test.skip(browserName === 'firefox', 'worker requests can’t be seen');
  const scripts: Promise<string>[] = [];
  page.context().on('response', (r) => {
    if (/\.m?js$/.test(new URL(r.url()).pathname)) scripts.push(r.text().catch(() => ''));
  });
  const has = async (encoder: string) =>
    (await Promise.all(scripts)).some((text) => text.includes(`${encoder} encoder worker failed to load`));
  await open(page, 'sound.wav');
  expect([await has('MP3'), await has('FLAC')]).toEqual([false, false]);
  await pick(page, 'FLAC');
  await runTool(page);
  expect([await has('MP3'), await has('FLAC')]).toEqual([false, true]);
  await pick(page, 'MP3');
  await expect(page.getByRole('link', { name: 'LAME 3.100 source code' })).toHaveAttribute('href', /lame\/3\.100/);
  await runTool(page);
  expect(await has('MP3')).toBe(true);
});

test('audio-convert: quality by keyboard, and making an MP3 smaller only when asked', async ({ page }) => {
  await open(page, 'tagged.mp3');
  await expect(page.getByRole('radiogroup', { name: 'Quality' })).toBeHidden();
  const shrink = page.getByRole('checkbox', { name: /Also re-encode files that already are MP3/ });
  await shrink.focus();
  await page.keyboard.press('Space');
  const quality = page.getByRole('radiogroup', { name: 'Quality' });
  await expect(quality.getByRole('radio', { name: '192 kb/s' })).toBeChecked();
  const outcome = line(page, 'tagged.mp3').locator('p');
  if ((await outcome.innerText()).includes('can’t decode')) return;
  await expect(outcome).toHaveText('Converted to MP3, 192 kb/s');
  await quality.getByRole('radio', { name: '192 kb/s' }).focus();
  await page.keyboard.press('ArrowUp');
  await expect(outcome).toHaveText('Converted to MP3, 128 kb/s');
  await page.locator('.ws-act button:has(kbd)').press('Enter');
  await expect(row(page, 'tagged.mp3').locator('.fmeta')).toContainText('128 kb/s', { timeout: 60_000 });
  const { bytes } = await download(page, row(page, 'tagged.mp3').getByRole('button', { name: 'Download' }));
  expect(bytes.length).toBeLessThan(readFileSync(fixture('tagged.mp3')).length / 2);
});

test('audio-convert: says lossless formats don’t improve lossy sound, and can be cancelled', async ({ page }) => {
  // Four minutes of noise: long enough to stop half-way.
  const { data, file } = noise(16, 'long.wav');
  const buffer = Buffer.concat([file.buffer, ...new Array<Buffer>(2400).fill(data)]);
  buffer.writeUInt32LE(buffer.length - 8, 4);
  buffer.writeUInt32LE(buffer.length - 44, 40);
  await open(page, 'tagged.mp3', { ...file, buffer });
  await pick(page, 'FLAC');
  await expect(page.getByText('The files get bigger, not better.')).toBeVisible();
  await pick(page, 'MP3');
  await page.locator('.ws-act button:has(kbd)').click();
  await page.locator('.ws-act').getByRole('button', { name: 'Cancel' }).click();
  await expect(row(page, 'long.wav').getByRole('alert')).toContainText('Cancel');
  await expect(row(page, 'long.wav').getByRole('button', { name: 'Download' })).toHaveCount(0);
});

test('audio-convert: empty, silent, Windows Media and other files are explained', async ({ page }) => {
  await page.goto('/en/audio-convert/');
  const add = (name: string, buffer: Buffer) => picker(page).setInputFiles({ name, mimeType: 'audio/mpeg', buffer });
  await add('empty.mp3', Buffer.alloc(0));
  await expect(page.getByText('“empty.mp3” is empty (0 bytes).')).toBeVisible();
  await add('notes.mp3', Buffer.from('not audio at all'));
  await expect(page.getByText('“notes.mp3” isn’t a file type this tool can open.')).toBeVisible();
  await add('old.wma', Buffer.from('3026b2758e66cf11a6d900aa0062ce6c', 'hex'));
  await expect(page.getByText('“old.wma” is a Windows Media file (WMV or WMA).')).toBeVisible();
  await picker(page).setInputFiles(fixture('silent.mp4'));
  await expect(line(page, 'silent.mp4').getByRole('alert')).toContainText('no sound');
  await expect(page.locator('.ws-act button:has(kbd)')).toBeDisabled();
});
