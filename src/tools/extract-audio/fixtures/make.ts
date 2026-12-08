/**
 * Regenerates the fixtures: `pnpm tsx src/tools/extract-audio/fixtures/make.ts`. Needs ffmpeg, a
 * system tool rather than a dependency: on PATH, or named by the FFMPEG variable. Made with ffmpeg 6.1.
 *
 * Three-second 64×48 test pictures at 10 fps, with a tone as the sound (440 Hz, 880 Hz for a second track).
 *
 *   clip.mp4        H.264 + AAC (mono, 48 kHz)        clip.webm    VP8 + Opus (mono)
 *   mp3.mkv         H.264 + MP3, in Matroska          silent.mp4   H.264, no audio track
 *   two-tracks.mkv  H.264 + AAC (English, 440 Hz) + Opus (Spanish, 880 Hz)
 *   pcm.mov         H.264 + 16-bit PCM (mono, 32 kHz), half a second
 *   audio-only.mp4  AAC only, no video                corrupt.mp4  a real MP4 header followed by junk
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const dir = new URL('./', import.meta.url).pathname;
const ffmpeg = process.env['FFMPEG'] ?? 'ffmpeg';
const ff = (...args: string[]) => execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { cwd: dir, stdio: 'inherit' });
const picture = ['-f', 'lavfi', '-i', 'testsrc=size=64x48:rate=10:duration=3'];
const tone = (hz: number) => ['-f', 'lavfi', '-i', `sine=frequency=${hz}:sample_rate=48000:duration=3`];
const clean = ['-map_metadata', '-1', '-fflags', '+bitexact'];
const h264 = ['-c:v', 'libx264', '-profile:v', 'baseline', '-pix_fmt', 'yuv420p', '-crf', '45'];

ff(...picture, ...tone(440), ...h264, '-c:a', 'aac', '-b:a', '16k', '-ac', '1', ...clean, '-movflags', '+faststart', 'clip.mp4');
ff(...picture, ...tone(440), '-c:v', 'libvpx', '-crf', '50', '-b:v', '20k', '-c:a', 'libopus', '-b:a', '8k', '-ac', '1', ...clean, 'clip.webm');
ff(...picture, ...tone(440), ...h264, '-c:a', 'libmp3lame', '-b:a', '32k', '-ac', '1', ...clean, 'mp3.mkv');
ff(...picture, ...h264, ...clean, 'silent.mp4');
ff(
  ...picture, ...tone(440), ...tone(880), ...h264,
  '-map', '0:v', '-map', '1:a', '-map', '2:a',
  '-c:a:0', 'aac', '-b:a:0', '16k', '-c:a:1', 'libopus', '-b:a:1', '8k', '-ac', '1',
  '-metadata:s:a:0', 'language=eng', '-metadata:s:a:1', 'language=spa',
  ...clean, 'two-tracks.mkv',
);
// Half a second of uncompressed sound: the one audio format every browser can decode, so re-encoding is tested everywhere.
ff('-f', 'lavfi', '-i', 'testsrc=size=64x48:rate=10:duration=0.5', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=32000:duration=0.5', ...h264, '-c:a', 'pcm_s16le', '-ac', '1', ...clean, 'pcm.mov');
ff(...tone(440), '-c:a', 'aac', '-b:a', '16k', '-ac', '1', ...clean, '-f', 'mp4', '-brand', 'isom', 'audio-only.mp4');

// The first 400 bytes of a real MP4 (its ftyp box and the start of moov), then a fixed junk pattern.
const head = readFileSync(`${dir}clip.mp4`).subarray(0, 400);
const junk = Uint8Array.from({ length: 1600 }, (_, i) => (i * 37 + 11) & 0xff);
writeFileSync(`${dir}corrupt.mp4`, Buffer.concat([head, junk]));
