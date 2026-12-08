/**
 * Regenerates the fixtures: `pnpm tsx src/tools/video-compress/fixtures/make.ts`. Needs ffmpeg, a
 * system tool rather than a dependency: on PATH, or named by the FFMPEG variable. Made with ffmpeg 6.1.
 *
 * Two-second moving test pictures, with a tone as the sound. The bitrates are kept well above what
 * the picture needs, so there is something to compress.
 *
 *   wide.mp4        640×500, 10 fps, H.264 + AAC (mono)    wide.webm    the same, VP8 + Opus
 *   clip.mov        160×120, H.264 + 16-bit PCM            clip.mkv     160×120, H.264 + Opus
 *   turned.mp4      162×120 with a 90° rotation flag (shown as 120×162), no sound
 *   tiny.webm       two black 160×120 VP8 frames: too little for any encoder to make smaller
 *   audio-only.mp4  AAC only, no video                     corrupt.mp4  a real MP4 header followed by junk
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';

const dir = new URL('./', import.meta.url).pathname;
const ffmpeg = process.env['FFMPEG'] ?? 'ffmpeg';
const ff = (...args: string[]) => execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { cwd: dir, stdio: 'inherit' });
const picture = (size: string, source = 'testsrc2') => ['-f', 'lavfi', '-i', `${source}=size=${size}:rate=10:duration=2`];
const tone = ['-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:duration=2'];
const clean = ['-map_metadata', '-1', '-fflags', '+bitexact'];
const h264 = (crf: number) => ['-c:v', 'libx264', '-profile:v', 'baseline', '-pix_fmt', 'yuv420p', '-crf', String(crf)];

ff(...picture('640x500'), ...tone, ...h264(33), '-c:a', 'aac', '-b:a', '32k', '-ac', '1', ...clean, '-movflags', '+faststart', 'wide.mp4');
ff(...picture('640x500'), ...tone, '-c:v', 'libvpx', '-crf', '20', '-b:v', '350k', '-c:a', 'libopus', '-b:a', '24k', '-ac', '1', ...clean, 'wide.webm');
ff(...picture('160x120'), ...tone, ...h264(18), '-c:a', 'pcm_s16le', '-ar', '8000', '-ac', '1', ...clean, 'clip.mov');
ff(...picture('160x120'), ...tone, ...h264(18), '-c:a', 'libopus', '-b:a', '24k', '-ac', '1', ...clean, 'clip.mkv');
ff(...picture('162x120'), ...h264(18), ...clean, 'flat.mp4');
ff('-display_rotation', '90', '-i', 'flat.mp4', '-c', 'copy', ...clean, 'turned.mp4');
rmSync(`${dir}flat.mp4`);
ff(...picture('160x120', 'color'), '-frames:v', '2', '-c:v', 'libvpx', '-b:v', '2k', ...clean, 'tiny.webm');
ff(...tone, '-c:a', 'aac', '-b:a', '16k', '-ac', '1', ...clean, '-f', 'mp4', '-brand', 'isom', 'audio-only.mp4');

// The first 400 bytes of a real MP4 (its ftyp box and the start of moov), then a fixed junk pattern.
const head = readFileSync(`${dir}wide.mp4`).subarray(0, 400);
const junk = Uint8Array.from({ length: 1600 }, (_, i) => (i * 37 + 11) & 0xff);
writeFileSync(`${dir}corrupt.mp4`, Buffer.concat([head, junk]));
