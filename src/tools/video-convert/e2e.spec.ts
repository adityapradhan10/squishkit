import type { Page } from '@playwright/test';
import { ALL_FORMATS, BufferSource, Input } from 'mediabunny';
import { readFileSync } from 'node:fs';
import { expect, runTool, test } from '../../../e2e/fixtures';

const fixture = (name: string) => new URL(`./fixtures/${name}`, import.meta.url).pathname;
const row = (page: Page, name: string) => page.locator('.file', { hasText: name });
const runButton = (page: Page) => page.locator('.ws-act button:has(kbd)');
const outcome = (page: Page) => page.locator('.cv-outcome');
const option = (page: Page, name: string) => page.getByRole('radio', { name, exact: true });
const pick = (page: Page, name: string) => page.locator('.cv-group label', { hasText: name }).click();

async function open(page: Page, file: string | { name: string; mimeType: string; buffer: Buffer }) {
  await page.goto('/en/video-convert/');
  await page.locator('input[type="file"]').setInputFiles(file);
  // The settings appear once the file has been read.
  await expect(page.locator('.cv-group').first()).toBeVisible({ timeout: 30_000 });
}

async function inspect(bytes: Buffer) {
  const input = new Input({ source: new BufferSource(bytes), formats: ALL_FORMATS });
  const video = (await input.getPrimaryVideoTrack())!;
  const sound = await input.getAudioTracks();
  return {
    mime: await input.getMimeType(),
    duration: await input.computeDuration(),
    codec: await video.getCodec(),
    width: await video.getDisplayWidth(),
    height: await video.getDisplayHeight(),
    frames: (await video.computePacketStats()).packetCount,
    audio: await Promise.all(sound.map((t) => t.getCodec())),
  };
}

/** Runs, downloads the result and reads it back with Mediabunny (here in Node, not in the page). */
async function convert(page: Page, name: string) {
  await runTool(page, 120_000);
  const wait = page.waitForEvent('download');
  await row(page, name).getByRole('button', { name: 'Download' }).click();
  const file = await wait;
  return { name: file.suggestedFilename(), ...(await inspect(readFileSync((await file.path())!))) };
}

const CODECS: Readonly<Record<string, string>> = { 'H.264': 'avc', VP9: 'vp9', VP8: 'vp8', AV1: 'av1', AAC: 'aac', Opus: 'opus', Vorbis: 'vorbis', PCM: 'pcm-s16' };

/** The codec the page says a track will have: "VP8 → H.264, re-encoded" or "AAC, copied". Null: not kept. */
async function promised(page: Page, track: 'Video' | 'Audio') {
  const text = await outcome(page).locator('.kv div', { hasText: track }).locator('dd').innerText();
  return text.includes('not kept') ? null : CODECS[/(\S+), /.exec(text)![1]!];
}

for (const [name, to, ext, mime] of [
  ['clip.mp4', 'MKV', 'mkv', 'video/x-matroska'],
  ['clip.mp4', 'MOV', 'mov', 'video/quicktime'],
  ['vp9.webm', 'MP4', 'mp4', 'video/mp4'],
] as const) {
  test(`video-convert: ${name} to ${to} copies every track @mobile`, async ({ page }) => {
    await open(page, fixture(name));
    await pick(page, to);
    await expect(outcome(page)).toContainText('no quality loss');
    await expect(outcome(page).locator('.kv')).not.toContainText('re-encoded');
    const before = await inspect(readFileSync(fixture(name)));
    const after = await convert(page, name);
    expect(after).toMatchObject({ name: name.replace(/\w+$/, ext), codec: before.codec, width: 160, height: 120, frames: before.frames, audio: before.audio });
    expect(after.mime).toContain(mime);
    expect(Math.abs(after.duration - before.duration)).toBeLessThan(0.05);
  });
}

for (const [name, to, mime] of [
  ['clip.mp4', 'WebM', 'video/webm'],
  ['clip.webm', 'MP4', 'video/mp4'],
  ['clip.mov', 'MP4', 'video/mp4'],
  ['clip.webm', 'MOV', 'video/quicktime'],
] as const) {
  test(`video-convert: ${name} to ${to} re-encodes to what it says, an honest note where the browser can’t`, async ({ page }, info) => {
    await open(page, fixture(name));
    if (await option(page, to).isDisabled()) {
      await expect(page.locator('.cv-group').first()).toContainText(/browser (can’t|doesn’t)/);
      info.annotations.push({ type: 'convert', description: `${name} → ${to}: off in this browser` });
      return;
    }
    await pick(page, to);
    const says = { video: await promised(page, 'Video'), audio: await promised(page, 'Audio') };
    if (name !== 'clip.mov') await expect(outcome(page)).toContainText('The picture is re-encoded');
    const after = await convert(page, name);
    info.annotations.push({ type: 'convert', description: `${name} → ${to}: ${after.codec} + ${after.audio.join()}` });
    expect(after).toMatchObject({ codec: says.video, width: 160, height: 120, frames: 10, audio: says.audio ? [says.audio] : [] });
    expect(after.mime).toContain(mime);
    expect(Math.abs(after.duration - 1)).toBeLessThan(0.15);
  });
}

test('video-convert: most compatible makes H.264, with a non-Latin name and the keyboard', async ({ page }, info) => {
  const name = 'ছুটির-ভিডিও.webm';
  await open(page, { name, mimeType: 'video/webm', buffer: readFileSync(fixture('vp9.webm')) });
  await expect(option(page, 'MP4')).toBeChecked();
  await expect(outcome(page)).toContainText('can’t play them');
  const wide = option(page, 'Most compatible');
  if (await wide.isDisabled()) {
    await expect(page.locator('.cv-group').nth(1)).toContainText('Most compatible: ');
    info.annotations.push({ type: 'convert', description: 'most compatible: off in this browser' });
  } else {
    await option(page, 'Copy if possible').focus();
    await page.keyboard.press('ArrowDown');
    await expect(wide).toBeChecked();
    await expect(outcome(page)).toContainText('VP9 → H.264, re-encoded');
  }
  const says = { codec: await promised(page, 'Video'), audio: [await promised(page, 'Audio')] };
  await runButton(page).press('Enter');
  await expect(row(page, name).getByRole('button', { name: 'Download' })).toBeVisible({ timeout: 60_000 });
  const wait = page.waitForEvent('download');
  await row(page, name).getByRole('button', { name: 'Download' }).click();
  const file = await wait;
  expect(file.suggestedFilename()).toBe('ছুটির-ভিডিও.mp4');
  expect(await inspect(readFileSync((await file.path())!))).toMatchObject({ ...says, width: 160, height: 120, frames: 10 });
  info.annotations.push({ type: 'convert', description: `most compatible: ${says.codec} + ${says.audio.join()}` });
});

test('video-convert: a turned (phone) video stays upright, copied or redrawn', async ({ page }) => {
  await open(page, fixture('turned.mp4'));
  await expect(page.locator('.video-stage')).toContainText('120 × 162');
  await pick(page, 'MOV');
  await expect(outcome(page)).toContainText('H.264, copied');
  expect(await convert(page, 'turned.mp4')).toMatchObject({ width: 120, height: 162, codec: 'avc', audio: [] });
  if (await option(page, 'MKV').isDisabled()) return;
  await pick(page, 'MKV');
  await expect(outcome(page)).toContainText('rotated or mirrored');
  expect(await convert(page, 'turned.mp4')).toMatchObject({ width: 120, height: 162, audio: [] });
});

test('video-convert: says what won’t be kept, and why MP4 isn’t offered for an MP4', async ({ page }) => {
  await open(page, fixture('full.mkv'));
  for (const what of ['Subtitles', 'Chapters', 'Attached files']) await expect(outcome(page).locator('.kv div', { hasText: what })).toContainText('Not kept');
  expect(await convert(page, 'full.mkv')).toMatchObject({ codec: 'avc', audio: ['aac', 'ac3'], frames: 10 });
  await page.locator('input[type="file"]').first().setInputFiles(fixture('clip.mp4'));
  await expect(page.getByText('MP4: your video already is this')).toBeVisible();
  await expect(option(page, 'MP4')).toBeDisabled();
});

test('video-convert: empty, damaged, audio-only and AVI files are explained', async ({ page }) => {
  await page.goto('/en/video-convert/');
  const input = page.locator('input[type="file"]');
  await input.setInputFiles({ name: 'empty.mp4', mimeType: 'video/mp4', buffer: Buffer.alloc(0) });
  await expect(page.getByText('“empty.mp4” is empty (0 bytes).')).toBeVisible();
  await input.setInputFiles({ name: 'old.avi', mimeType: 'video/mp4', buffer: Buffer.from('RIFF\0\0\0\0AVI LIST', 'latin1') });
  await expect(page.getByText('“old.avi” is an old AVI video.')).toBeVisible();
  for (const [name, message] of [
    ['corrupt.mp4', 'couldn’t be read as a video'],
    ['audio-only.mp4', 'no video track'],
  ] as const) {
    await input.setInputFiles(fixture(name));
    await expect(page.locator('.ws-main').getByRole('alert')).toContainText(message, { timeout: 30_000 });
    await expect(runButton(page)).toBeDisabled();
  }
});
