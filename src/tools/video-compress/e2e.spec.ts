import type { Page } from '@playwright/test';
import { ALL_FORMATS, BufferSource, Input } from 'mediabunny';
import { readFileSync } from 'node:fs';
import { expect, runTool, test } from '../../../e2e/fixtures';

const fixture = (name: string) => new URL(`./fixtures/${name}`, import.meta.url).pathname;
const row = (page: Page, name: string) => page.locator('.file', { hasText: name });
const runButton = (page: Page) => page.locator('.ws-act button:has(kbd)');
const choose = (page: Page, group: string, option: string) => page.getByRole('radiogroup', { name: group }).locator('label', { hasText: option }).click();

async function open(page: Page, file: string | { name: string; mimeType: string; buffer: Buffer }) {
  await page.goto('/en/video-compress/');
  await page.locator('input[type="file"]').setInputFiles(file);
  // The details appear once the file has been read.
  await expect(page.locator('.kv-facts')).toBeVisible({ timeout: 30_000 });
}

/** Whether this browser can compress the open file. Where it can't, the reason must be shown and the button must be off. */
async function canCompress(page: Page) {
  if (await page.locator('.vc-outcome').isVisible()) return true;
  await expect(page.locator('.ws-side').getByRole('alert')).toContainText(/can’t (de|en)code|needs WebCodecs/);
  await expect(runButton(page)).toBeDisabled();
  return false;
}

async function inspect(bytes: Buffer) {
  const input = new Input({ source: new BufferSource(bytes), formats: ALL_FORMATS });
  const video = (await input.getPrimaryVideoTrack())!;
  return {
    size: bytes.length,
    mime: await input.getMimeType(),
    duration: await input.computeDuration(),
    codec: await video.getCodec(),
    width: await video.getDisplayWidth(),
    height: await video.getDisplayHeight(),
    audio: (await (await input.getPrimaryAudioTrack())?.getCodec()) ?? null,
  };
}

/** Downloads the result and reads it back with Mediabunny (here in Node, not in the page). */
async function download(page: Page, name: string) {
  const wait = page.waitForEvent('download');
  await row(page, name).getByRole('button', { name: 'Download' }).click();
  const file = await wait;
  return { name: file.suggestedFilename(), ...(await inspect(readFileSync((await file.path())!))) };
}

for (const [name, audio] of [
  ['wide.mp4', 'AAC'],
  ['wide.webm', 'Opus'],
  ['clip.mov', 'PCM'],
  ['clip.mkv', 'Opus'],
] as const) {
  test(`video-compress: ${name} gets smaller in the codec it says, an honest note where the browser can’t @mobile`, async ({ page }, info) => {
    await open(page, fixture(name));
    await expect(page.locator('.kv-facts')).toContainText(audio);
    if (!(await canCompress(page))) {
      info.annotations.push({ type: 'compress', description: `${name} can’t be compressed in this browser.` });
      return;
    }
    const says = await page.locator('.vc-outcome').innerText();
    await runTool(page, 120_000);
    const before = await inspect(readFileSync(fixture(name)));
    const out = await download(page, name);
    info.annotations.push({ type: 'compress', description: `${name}: ${before.size} → ${out.size} bytes, ${out.mime}` });
    expect(out.size).toBeLessThan(before.size);
    expect(out).toMatchObject({ width: before.width, height: before.height });
    expect(Math.abs(out.duration - before.duration)).toBeLessThan(0.15);
    // Exactly what the page promised: H.264 in MP4, or VP9, VP8 or AV1 in WebM.
    const [, container, video, sound] = /Saved as (\S+) with (\S+) video and (\S+) sound/.exec(says)!;
    expect(out.name).toBe(name.replace(/\.\w+$/, `-compressed.${container!.toLowerCase()}`));
    expect(out.mime).toContain(`video/${container!.toLowerCase()}`);
    expect(out.codec).toBe({ 'H.264': 'avc', VP9: 'vp9', VP8: 'vp8', AV1: 'av1' }[video!]);
    expect(container === 'MP4').toBe(video === 'H.264');
    expect(out.audio).toBe(sound!.toLowerCase());
    await expect(row(page, name).locator('.fmeta')).toContainText(`${container} · ${video}`);
  });
}

test('video-compress: target size, 480p and no sound, with a non-Latin name and the keyboard', async ({ page, browserName }) => {
  const name = 'ছুটির-ভিডিও.webm';
  await open(page, { name, mimeType: 'video/webm', buffer: readFileSync(fixture('wide.webm')) });
  await expect(page.locator('.vc-outcome')).toBeVisible();
  const balanced = page.getByRole('radio', { name: 'Balanced' });
  await expect(balanced).toBeChecked();
  await balanced.focus();
  await balanced.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('radio', { name: 'Target size' })).toBeChecked();
  // The default 25 MB is more than this video already is, so there is nothing to do.
  await expect(page.locator('.ws-side').getByRole('alert')).toContainText('already within that size');
  await expect(runButton(page)).toBeDisabled();
  await page.keyboard.press('Control+Enter');
  await expect(row(page, name).getByRole('alert')).toHaveCount(0);

  const size = page.getByRole('textbox', { name: 'Largest size' });
  await size.fill('0.01');
  await size.press('Enter');
  await expect(page.locator('.ws-side').getByRole('alert')).toContainText('too long for that size');
  await size.fill('0.06');
  await size.press('Enter');
  await choose(page, 'Resolution', '480p');
  await choose(page, 'Sound', 'Remove');
  await expect(page.locator('.vc-outcome')).toContainText('no sound');
  await expect(page.locator('.vc-estimate')).toContainText(/about 5\d kB/);
  await runTool(page, 120_000);
  const out = await download(page, name);
  expect(out.size).toBeLessThan(readFileSync(fixture('wide.webm')).length);
  // Playwright's WebKit takes bitrates many times too high, so even the corrected goes can miss; the page must then say so.
  const note = row(page, name).locator('.fmeta');
  if (browserName === 'webkit' && out.size > 60_000) await expect(note).toContainText('Over your target size');
  else {
    expect(out.size).toBeLessThanOrEqual(60_000);
    await expect(note).not.toContainText('Over your target size');
  }
  expect(out.name).toMatch(/^ছুটির-ভিডিও-compressed\.(mp4|webm)$/);
  // 640×500 with its shorter side brought to 480, in even numbers.
  expect(out).toMatchObject({ width: 614, height: 480, audio: null });
  expect(out.duration).toBeCloseTo(2, 0);
});

test('video-compress: a turned (phone) video stays upright', async ({ page }) => {
  await open(page, fixture('turned.mp4'));
  await expect(page.locator('.kv-facts')).toContainText('120 × 162');
  if (!(await canCompress(page))) return;
  await runTool(page, 120_000);
  const out = await download(page, 'turned.mp4');
  expect(out).toMatchObject({ width: 120, height: 162, audio: null });
  expect(out.size).toBeLessThan(readFileSync(fixture('turned.mp4')).length);
});

test('video-compress: says so when the result isn’t smaller, and offers no larger file', async ({ page, browserName }) => {
  await open(page, fixture('tiny.webm'));
  await expect(page.locator('.vc-outcome')).toContainText('may not be smaller');
  await runTool(page, 120_000);
  // WebKit's VP9 frames are so small that it does shrink even this file; then the result must really be smaller.
  if (browserName === 'webkit' && (await row(page, 'tiny.webm').getByRole('button', { name: 'Download' }).count())) {
    expect((await download(page, 'tiny.webm')).size).toBeLessThan(readFileSync(fixture('tiny.webm')).length);
    return;
  }
  await expect(row(page, 'tiny.webm').getByRole('alert')).toContainText('no smaller than your video');
  await expect(page.getByRole('button', { name: 'Download' })).toHaveCount(0);
});

test('video-compress: empty, damaged and audio-only files are explained', async ({ page }) => {
  await page.goto('/en/video-compress/');
  const pick = page.locator('input[type="file"]');
  await pick.setInputFiles({ name: 'empty.mp4', mimeType: 'video/mp4', buffer: Buffer.alloc(0) });
  await expect(page.getByText('“empty.mp4” is empty (0 bytes).')).toBeVisible();
  for (const [name, message] of [
    ['corrupt.mp4', 'couldn’t be read as a video'],
    ['audio-only.mp4', 'no video track'],
  ] as const) {
    await pick.setInputFiles(fixture(name));
    await expect(page.locator('.ws-main').getByRole('alert')).toContainText(message, { timeout: 30_000 });
    await expect(runButton(page)).toBeDisabled();
  }
});
