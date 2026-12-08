/**
 * Regenerates the fixtures: `pnpm tsx src/tools/video-trim/fixtures/make.ts`. Needs ffmpeg, a system
 * tool rather than a dependency: on PATH, or named by the FFMPEG variable. Made with ffmpeg 6.1.
 *
 * Four-second 64×48 test pictures at 10 fps with a keyframe every second (at 0, 1, 2 and 3 s) and
 * a 440 Hz tone, so the tests know where a fast cut must land.
 *
 *   clip.mp4         H.264 + AAC          clip.mov   the same streams in QuickTime
 *   clip.webm        VP8 + Opus           clip.mkv   the same streams in Matroska
 *   audio-only.mp4   AAC only, no video
 *   corrupt.mp4      a real MP4 header followed by junk
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const dir = new URL('./', import.meta.url).pathname;
const ffmpeg = process.env['FFMPEG'] ?? 'ffmpeg';
const ff = (...args: string[]) => execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { cwd: dir, stdio: 'inherit' });
const picture = ['-f', 'lavfi', '-i', 'testsrc=size=64x48:rate=10:duration=4'];
const tone = (seconds: number) => ['-f', 'lavfi', '-i', `sine=frequency=440:sample_rate=48000:duration=${seconds}`];
const clean = ['-map_metadata', '-1', '-fflags', '+bitexact'];
const keyEverySecond = ['-g', '10', '-keyint_min', '10'];

ff(...picture, ...tone(4), '-c:v', 'libx264', '-profile:v', 'baseline', '-pix_fmt', 'yuv420p', ...keyEverySecond, '-sc_threshold', '0', '-crf', '45',
  '-c:a', 'aac', '-b:a', '16k', '-ac', '1', ...clean, '-movflags', '+faststart', 'clip.mp4');
ff(...picture, ...tone(4), '-c:v', 'libvpx', ...keyEverySecond, '-crf', '50', '-b:v', '20k', '-c:a', 'libopus', '-b:a', '8k', '-ac', '1', ...clean, 'clip.webm');
ff('-i', 'clip.mp4', '-c', 'copy', ...clean, 'clip.mov');
ff('-i', 'clip.webm', '-c', 'copy', ...clean, 'clip.mkv');
ff(...tone(2), '-c:a', 'aac', '-b:a', '16k', '-ac', '1', ...clean, '-f', 'mp4', '-brand', 'isom', 'audio-only.mp4');

// The first 400 bytes of a real MP4 (its ftyp box and the start of moov), then a fixed junk pattern.
const head = readFileSync(`${dir}clip.mp4`).subarray(0, 400);
const junk = Uint8Array.from({ length: 1600 }, (_, i) => (i * 37 + 11) & 0xff);
writeFileSync(`${dir}corrupt.mp4`, Buffer.concat([head, junk]));
