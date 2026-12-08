import type { Page } from '@playwright/test';
import { ALL_FORMATS, BufferSource, Input } from 'mediabunny';
import { readFileSync } from 'node:fs';
import { expect, runTool, test } from '../../../e2e/fixtures';

const fixture = (name: string) => new URL(`./fixtures/${name}`, import.meta.url).pathname;
const row = (page: Page, name: string) => page.locator('.file', { hasText: name });

async function open(page: Page, file: string | { name: string; mimeType: string; buffer: Buffer }) {
  await page.goto('/en/video-trim/');
  await page.locator('input[type="file"]').setInputFiles(file);
}

async function typeTime(page: Page, label: 'Start' | 'End', value: string) {
  const box = page.getByRole('textbox', { name: label, exact: true });
  await box.fill(value);
  await box.press('Enter');
}

/** Downloads the result and reads it back with Mediabunny (here in Node, not in the page). */
async function download(page: Page, name: string) {
  const wait = page.waitForEvent('download');
  await row(page, name).getByRole('button', { name: 'Download' }).click();
  const file = await wait;
  const bytes = readFileSync((await file.path())!);
  const input = new Input({ source: new BufferSource(bytes), formats: ALL_FORMATS });
  const video = await input.getPrimaryVideoTrack();
  return {
    name: file.suggestedFilename(),
    mime: await input.getMimeType(),
    duration: await input.computeDuration(),
    codec: await video?.getCodec(),
    videoStart: await video?.getFirstTimestamp(),
    audio: (await input.getPrimaryAudioTrack()) !== null,
  };
}

test('video-trim: fast cut snaps to the keyframe and keeps WebM @mobile', async ({ page }) => {
  await open(page, fixture('clip.webm'));
  await expect(page.getByRole('textbox', { name: 'End', exact: true })).toHaveValue('0:04.000', { timeout: 30_000 });
  await typeTime(page, 'Start', '0:01.4');
  await typeTime(page, 'End', '3.2');
  await expect(page.getByRole('textbox', { name: 'Start', exact: true })).toHaveValue('0:01.400');
  await expect(page.getByText('Clip: 0:01.800 of 0:04.000')).toBeVisible();
  // The fixtures have a keyframe every second, so a fast cut from 1.4 s starts at 1 s.
  await expect(page.getByText('The fast cut starts at 0:01.000')).toBeVisible({ timeout: 30_000 });
  await runTool(page);
  await expect(row(page, 'clip.webm').locator('.fmeta')).toContainText('0:01.000 – 0:03.200');
  const out = await download(page, 'clip.webm');
  expect(out.name).toBe('clip-trimmed.webm');
  expect(out.mime).toMatch(/^video\/webm/);
  // 1 s to 3.2 s, give or take a frame and an audio packet.
  expect(out.duration).toBeGreaterThan(2.1);
  expect(out.duration).toBeLessThan(2.4);
  expect(out).toMatchObject({ codec: 'vp8', audio: true });
  expect(out.videoStart).toBeCloseTo(0, 2);
});

test('video-trim: MP4 with a non-Latin name, keyboard and playhead', async ({ page }) => {
  await open(page, { name: 'ছুটির-ভিডিও.mp4', mimeType: 'video/mp4', buffer: readFileSync(fixture('clip.mp4')) });
  const start = page.getByRole('textbox', { name: 'Start', exact: true });
  await expect(start).toHaveValue('0:00.000', { timeout: 30_000 });

  // The range slider's thumbs move with the arrow keys.
  const thumb = page.getByRole('slider', { name: /^Start/ });
  await thumb.focus();
  await thumb.press('ArrowRight');
  await thumb.press('ArrowRight');
  await expect(start).toHaveValue('0:00.200');
  const endThumb = page.getByRole('slider', { name: /^End/ });
  await endThumb.focus();
  await endThumb.press('Home');
  await expect(page.getByRole('textbox', { name: 'End', exact: true })).toHaveValue('0:00.200');
  await expect(page.getByRole('alert')).toContainText('The start must be before the end.');
  await endThumb.press('End');

  // "Start here" takes the player's position (when this browser can play the file).
  const video = page.locator('.trim-stage video');
  if (await video.count()) {
    await video.evaluate((v: HTMLVideoElement) => new Promise((done) => {
      v.addEventListener('seeked', done, { once: true });
      v.currentTime = 2;
    }));
    await page.getByRole('button', { name: 'Start here' }).click();
    await expect(start).toHaveValue('0:02.000');
  } else {
    await typeTime(page, 'Start', '2');
  }
  await expect(page.getByText('Your start is on a keyframe')).toBeVisible({ timeout: 30_000 });
  await runTool(page);
  await expect(row(page, 'ছুটির-ভিডিও.mp4').locator('.fmeta')).toContainText('0:02.000 – 0:04.000');
  const out = await download(page, 'ছুটির-ভিডিও.mp4');
  expect(out.name).toBe('ছুটির-ভিডিও-trimmed.mp4');
  expect(out).toMatchObject({ codec: 'avc', audio: true });
  expect(out.mime).toMatch(/^video\/mp4/);
  expect(out.duration).toBeCloseTo(2, 1);
});

for (const name of ['clip.webm', 'clip.mp4', 'clip.mov', 'clip.mkv']) {
  test(`video-trim: exact cut of ${name} where the browser can re-encode it, an honest note where it can’t`, async ({ page }, info) => {
    await open(page, fixture(name));
    await expect(page.getByRole('textbox', { name: 'End', exact: true })).toHaveValue(/^0:04\.0/, { timeout: 30_000 });
    const exact = page.getByRole('radio', { name: 'Exact frame' });
    if (await exact.isDisabled()) {
      info.annotations.push({ type: 'exact', description: `Exact cuts of ${name} are unavailable in this browser.` });
      await expect(page.locator('.ws-side').getByText(/Exact cuts need WebCodecs|can’t (de|en)code/)).toBeVisible();
      return;
    }
    await page.locator('label', { hasText: 'Exact frame' }).click();
    await expect(page.getByText('Re-encoding is slower')).toBeVisible();
    await typeTime(page, 'Start', '1.4');
    await typeTime(page, 'End', '2.5');
    await runTool(page, 120_000);
    await expect(row(page, name).locator('.fmeta')).toContainText('0:01.400 – 0:02.500');
    const out = await download(page, name);
    expect(out.name).toBe(name.replace('.', '-trimmed.'));
    expect(out.mime).toMatch(name.endsWith('.webm') ? /^video\/webm/ : name.endsWith('.mkv') ? /^video\/x-matroska/ : name.endsWith('.mov') ? /^video\/quicktime/ : /^video\/mp4/);
    // Starts on the exact frame at 1.4 s: 1.1 s long, give or take a frame and an audio packet.
    expect(out.duration).toBeGreaterThan(1.0);
    expect(out.duration).toBeLessThan(1.25);
    expect(out.audio).toBe(true);
    expect(out.videoStart).toBeCloseTo(0, 2);
    info.annotations.push({ type: 'exact', description: `${name} re-encoded as ${out.codec}` });
  });
}

test.describe('files it can’t trim', () => {
  test('video-trim: empty, damaged and audio-only files are explained', async ({ page }) => {
    await open(page, { name: 'empty.mp4', mimeType: 'video/mp4', buffer: Buffer.alloc(0) });
    await expect(page.getByText('“empty.mp4” is empty (0 bytes).')).toBeVisible();
    await page.locator('input[type="file"]').setInputFiles({ name: 'notes.mp4', mimeType: 'video/mp4', buffer: Buffer.from('not a video at all') });
    await expect(page.getByText('“notes.mp4” isn’t a file type this tool can open.')).toBeVisible();

    await page.locator('input[type="file"]').setInputFiles(fixture('corrupt.mp4'));
    await expect(page.locator('.ws-main').getByRole('alert')).toContainText('couldn’t be read as a video', { timeout: 30_000 });
    await runTool(page);
    await expect(row(page, 'corrupt.mp4').getByRole('alert')).toContainText('couldn’t be read as a video');

    await page.locator('input[type="file"]').setInputFiles(fixture('audio-only.mp4'));
    await expect(page.locator('.ws-main').getByRole('alert')).toContainText('no video track', { timeout: 30_000 });
  });

  test('video-trim: times it can’t use are explained', async ({ page }) => {
    await open(page, fixture('clip.mp4'));
    await expect(page.getByRole('textbox', { name: 'End', exact: true })).toHaveValue('0:04.000', { timeout: 30_000 });
    await typeTime(page, 'Start', 'soon');
    await expect(page.getByText('Type a time like 1:05 or 1:05.250.')).toBeVisible();
    await typeTime(page, 'Start', '0:01');
    await expect(page.getByText('Type a time like')).toBeHidden();
    await typeTime(page, 'End', '9:00');
    await expect(page.getByRole('alert')).toContainText('from 0:00 to 0:04.000');
    await runTool(page);
    await expect(row(page, 'clip.mp4').getByRole('alert')).toContainText('from 0:00 to 0:04.000');
  });
});
