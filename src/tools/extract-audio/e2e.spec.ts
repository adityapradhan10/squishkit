import type { Page } from '@playwright/test';
import { ALL_FORMATS, BufferSource, Input } from 'mediabunny';
import { readFileSync } from 'node:fs';
import { expect, runTool, test } from '../../../e2e/fixtures';

const fixture = (name: string) => new URL(`./fixtures/${name}`, import.meta.url).pathname;
const row = (page: Page, name: string) => page.locator('.file', { hasText: name });

async function open(page: Page, file: string | { name: string; mimeType: string; buffer: Buffer }) {
  await page.goto('/en/extract-audio/');
  await page.locator('input[type="file"]').setInputFiles(file);
  // The audio details appear once the file has been read.
  await expect(page.locator('.xa-track').first()).toBeVisible({ timeout: 30_000 });
}

/** Downloads the result and reads it back with Mediabunny (here in Node, not in the page). */
async function download(page: Page, name: string) {
  const wait = page.waitForEvent('download');
  await row(page, name).getByRole('button', { name: 'Download' }).click();
  const file = await wait;
  const bytes = readFileSync((await file.path())!);
  const input = new Input({ source: new BufferSource(bytes), formats: ALL_FORMATS });
  const audio = await input.getPrimaryAudioTrack();
  return {
    name: file.suggestedFilename(),
    mime: await input.getMimeType(),
    duration: await input.computeDuration(),
    codec: await audio?.getCodec(),
    video: (await input.getPrimaryVideoTrack()) !== null,
  };
}

const format = (page: Page, name: string) => page.getByRole('radio', { name, exact: false });

test('extract-audio: copies the AAC sound of an MP4 with a non-Latin name, no re-encoding @mobile', async ({ page }) => {
  await open(page, { name: 'ছুটির-ভিডিও.mp4', mimeType: 'video/mp4', buffer: readFileSync(fixture('clip.mp4')) });
  const card = page.locator('.xa-track');
  await expect(card).toContainText('AAC');
  await expect(card).toContainText('Mono');
  await expect(card).toContainText('48,000 Hz');
  await expect(card).toContainText('0:03.0');
  // Copying the original is the default, and says so.
  await expect(format(page, 'Original (no re-encode)')).toBeChecked();
  await expect(page.getByText('copied exactly as it is')).toContainText('.m4a');
  await runTool(page);
  await expect(row(page, 'ছুটির-ভিডিও.mp4').locator('.fmeta')).toContainText('AAC · 0:03.0');
  const out = await download(page, 'ছুটির-ভিডিও.mp4');
  expect(out.name).toBe('ছুটির-ভিডিও.m4a');
  expect(out.mime).toMatch(/^audio\/mp4/);
  expect(out).toMatchObject({ codec: 'aac', video: false });
  expect(out.duration).toBeGreaterThan(2.9);
  expect(out.duration).toBeLessThan(3.2);
});

test('extract-audio: copies Opus out of WebM into an .opus file', async ({ page, browserName }) => {
  await open(page, fixture('clip.webm'));
  await runTool(page);
  const out = await download(page, 'clip.webm');
  // Firefox renames a downloaded Ogg file's extension to .ogx whatever the page asks for.
  expect(out.name).toBe(browserName === 'firefox' ? 'clip.ogx' : 'clip.opus');
  expect(out.mime).toMatch(/^audio\/ogg/);
  expect(out).toMatchObject({ codec: 'opus', video: false });
  expect(out.duration).toBeGreaterThan(2.9);
  expect(out.duration).toBeLessThan(3.2);
});

test('extract-audio: a video with two audio tracks lets you pick one, by keyboard', async ({ page, browserName }) => {
  await open(page, fixture('two-tracks.mkv'));
  await expect(page.locator('.xa-track')).toHaveCount(2);
  await expect(page.locator('.xa-track').nth(0)).toContainText('English');
  await expect(page.locator('.xa-track').nth(1)).toContainText('Spanish');
  const first = page.getByRole('radio', { name: /^Track 1/ });
  await expect(first).toBeChecked();
  await first.focus();
  await first.press('ArrowDown');
  await expect(page.getByRole('radio', { name: /^Track 2/ })).toBeChecked();
  await expect(page.locator('.xa-track.is-picked')).toContainText('Spanish');
  await runTool(page);
  const out = await download(page, 'two-tracks.mkv');
  expect(out.name).toBe(browserName === 'firefox' ? 'two-tracks.ogx' : 'two-tracks.opus');
  expect(out.codec).toBe('opus');
});

test('extract-audio: audio-only MP4 and MP3-in-Matroska are copied too', async ({ page }) => {
  await open(page, fixture('audio-only.mp4'));
  await runTool(page);
  expect(await download(page, 'audio-only.mp4')).toMatchObject({ name: 'audio-only.m4a', codec: 'aac', video: false });
  await page.locator('input[type="file"]').setInputFiles(fixture('mp3.mkv'));
  await expect(row(page, 'mp3.mkv')).toBeVisible();
  await runTool(page);
  const out = await download(page, 'mp3.mkv');
  expect(out).toMatchObject({ name: 'mp3.mp3', codec: 'mp3', video: false });
  expect(out.mime).toMatch(/^audio\/mpeg/);
});

test.describe('re-encoding', () => {
  test('extract-audio: WAV, and MP3 through LAME, which loads only for MP3 @mobile', async ({ page, browserName }) => {
    // The text of every script the page loads, to see whether the LAME chunk is among them.
    const scripts: Promise<string>[] = [];
    page.context().on('response', (r) => {
      if (/\.m?js$/.test(new URL(r.url()).pathname)) scripts.push(r.text().catch(() => ''));
    });
    const hasLame = async () => (await Promise.all(scripts)).some((text) => text.includes('MP3 encoder worker failed to load'));
    await open(page, fixture('pcm.mov'));
    await expect(page.locator('.xa-track')).toContainText('PCM');

    await page.locator('label', { hasText: 'WAV' }).click();
    await expect(page.getByText('uncompressed 16-bit WAV')).toBeVisible();
    await runTool(page);
    const wav = await download(page, 'pcm.mov');
    expect(wav).toMatchObject({ name: 'pcm.wav', codec: 'pcm-s16', video: false });
    expect(wav.mime).toMatch(/^audio\/(wav|x-wav)/);
    expect(wav.duration).toBeCloseTo(0.5, 1);
    expect(await hasLame()).toBe(false);

    await page.locator('label', { hasText: 'MP3' }).click();
    await expect(page.getByText('MP3 is made with LAME')).toBeVisible();
    await expect(page.getByRole('link', { name: 'LAME 3.100 source code' })).toHaveAttribute('href', /lame\/3\.100/);
    // Changing the setting marks the earlier result out of date; run again.
    await runTool(page);
    const mp3 = await download(page, 'pcm.mov');
    expect(mp3).toMatchObject({ name: 'pcm.mp3', codec: 'mp3', video: false });
    expect(mp3.mime).toMatch(/^audio\/mpeg/);
    expect(mp3.duration).toBeGreaterThan(0.4);
    expect(mp3.duration).toBeLessThan(0.7);
    // Firefox doesn't report requests made by a worker to the page, so only the other browsers can see it load.
    if (browserName !== 'firefox') expect(await hasLame()).toBe(true);
  });

  for (const [name, target] of [
    ['clip.mp4', 'WAV'],
    ['clip.webm', 'MP3'],
  ] as const) {
    test(`extract-audio: re-encodes ${name} as ${target} where the browser can decode it, an honest note where it can’t`, async ({ page }, info) => {
      await open(page, fixture(name));
      const radio = format(page, target);
      if (await radio.isDisabled()) {
        info.annotations.push({ type: 'decode', description: `${name} can’t be decoded in this browser.` });
        await expect(page.locator('.ws-side').getByText('can’t decode this audio’s format')).toBeVisible();
        return;
      }
      await page.locator('label', { hasText: target }).first().click();
      await runTool(page, 120_000);
      const out = await download(page, name);
      expect(out.name).toBe(name.replace(/\..+$/, target === 'WAV' ? '.wav' : '.mp3'));
      expect(out.codec).toBe(target === 'WAV' ? 'pcm-s16' : 'mp3');
      expect(out.duration).toBeGreaterThan(2.8);
      expect(out.duration).toBeLessThan(3.4);
    });
  }

  test('extract-audio: AAC and Opus are offered only where the browser can encode them, and work there', async ({ page }, info) => {
    await open(page, fixture('pcm.mov'));
    for (const [name, api] of [
      ['AAC', 'aac'],
      ['Opus', 'opus'],
    ] as const) {
      const can = await page.evaluate(async (codec) => {
        if (typeof AudioEncoder === 'undefined') return false;
        const config = codec === 'aac' ? { codec: 'mp4a.40.2', sampleRate: 11025, numberOfChannels: 1 } : { codec: 'opus', sampleRate: 48000, numberOfChannels: 1 };
        return (await AudioEncoder.isConfigSupported(config)).supported === true;
      }, api);
      const radio = format(page, name);
      if (!can) {
        await expect(radio).toBeDisabled();
        await expect(page.locator('.ws-side').getByText('can’t encode this format')).toBeVisible();
      } else {
        await expect(radio).toBeEnabled();
        await page.locator('label', { hasText: name }).click();
        await runTool(page, 120_000);
        const out = await download(page, 'pcm.mov');
        expect(out.codec).toBe(api);
        expect(out.duration).toBeGreaterThan(0.4);
        expect(out.duration).toBeLessThan(0.8);
      }
      info.annotations.push({ type: 'encode', description: `${name} encoding ${can ? 'available' : 'unavailable'}` });
    }
  });
});

test.describe('files it can’t use', () => {
  test('extract-audio: empty, damaged and silent videos are explained', async ({ page }) => {
    await page.goto('/en/extract-audio/');
    await page.locator('input[type="file"]').setInputFiles({ name: 'empty.mp4', mimeType: 'video/mp4', buffer: Buffer.alloc(0) });
    await expect(page.getByText('“empty.mp4” is empty (0 bytes).')).toBeVisible();
    await page.locator('input[type="file"]').setInputFiles({ name: 'notes.mp4', mimeType: 'video/mp4', buffer: Buffer.from('not a video at all') });
    await expect(page.getByText('“notes.mp4” isn’t a file type this tool can open.')).toBeVisible();

    await page.locator('input[type="file"]').setInputFiles(fixture('corrupt.mp4'));
    await expect(page.locator('.ws-main').getByRole('alert')).toContainText('couldn’t be read as a video', { timeout: 30_000 });
    await runTool(page);
    await expect(row(page, 'corrupt.mp4').getByRole('alert')).toContainText('couldn’t be read as a video');

    await page.locator('input[type="file"]').setInputFiles(fixture('silent.mp4'));
    await expect(page.locator('.ws-main').getByRole('alert')).toContainText('no audio track', { timeout: 30_000 });
    await runTool(page);
    await expect(row(page, 'silent.mp4').getByRole('alert')).toContainText('no audio track');
  });
});
