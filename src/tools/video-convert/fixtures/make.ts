/**
 * Regenerates the fixtures: `pnpm tsx src/tools/video-convert/fixtures/make.ts`. Needs ffmpeg, a
 * system tool rather than a dependency: on PATH, or named by the FFMPEG variable. Made with ffmpeg 6.1.
 *
 * One-second moving test pictures (160×120, 10 fps) with a tone as the sound.
 *
 *   clip.mp4     H.264 + AAC, titled "Test clip"         clip.mov     H.264 + 16-bit PCM
 *   clip.webm    VP8 + Vorbis                            vp9.webm     VP9 + Opus
 *   full.mkv     H.264 + AAC + AC-3, with subtitles, a chapter and an attached text file
 *   turned.mp4   162×120 with a 90° rotation flag (shown as 120×162), no sound
 *   hidden.mp4   H.264 whose first half second is cut off by an edit list only
 *   tenbit.mkv   10-bit H.264 + AAC                      h265.mp4     H.265 + AAC
 *   audio-only.mp4   AAC only, no video                  corrupt.mp4  a real MP4 header followed by junk
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';

const dir = new URL('./', import.meta.url).pathname;
const ffmpeg = process.env['FFMPEG'] ?? 'ffmpeg';
const run = (args: string[]) => execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { cwd: dir, stdio: 'inherit' });
const bare = ['-map_metadata', '-1', '-fflags', '+bitexact', '-flags:v', '+bitexact'];
const picture = (size = '160x120') => ['-f', 'lavfi', '-i', `testsrc2=size=${size}:rate=10:duration=1`];
const tone = ['-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000:duration=1'];
const clip = [...picture(), ...tone];
const avc = ['-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', '30'];
const aac = ['-c:a', 'aac', '-b:a', '32k', '-ac', '1'];

run([...clip, ...avc, ...aac, ...bare, '-metadata', 'title=Test clip', 'clip.mp4']);
run([...clip, ...avc, '-c:a', 'pcm_s16le', '-ar', '8000', '-ac', '1', ...bare, 'clip.mov']);
run([...clip, '-c:v', 'libvpx', '-b:v', '80k', '-c:a', 'libvorbis', '-ac', '1', ...bare, 'clip.webm']);
run([...clip, '-c:v', 'libvpx-vp9', '-b:v', '80k', '-c:a', 'libopus', '-b:a', '24k', '-ac', '1', ...bare, 'vp9.webm']);
run([...clip, ...avc, '-profile:v', 'high10', '-pix_fmt', 'yuv420p10le', ...aac, ...bare, 'tenbit.mkv']);
run([...clip, '-c:v', 'libx265', '-x265-params', 'log-level=none:info=0', '-crf', '34', '-tag:v', 'hvc1', ...aac, ...bare, 'h265.mp4']);

writeFileSync(`${dir}words.srt`, '1\n00:00:00,000 --> 00:00:01,000\nHello\n');
writeFileSync(`${dir}chapters.txt`, ';FFMETADATA1\n[CHAPTER]\nTIMEBASE=1/10\nSTART=0\nEND=10\ntitle=One\n');
const extra = ['-i', 'words.srt', '-i', 'chapters.txt', '-map', '0', '-map', '1', '-map', '1', '-map', '2', '-map_chapters', '3'];
run([...clip, ...extra, ...avc, ...aac, '-c:a:1', 'ac3', '-b:a:1', '64k', '-c:s', 'srt', '-attach', 'words.srt', '-metadata:s:t', 'mimetype=text/plain', ...bare, 'full.mkv']);
rmSync(`${dir}words.srt`);
rmSync(`${dir}chapters.txt`);

run([...picture('162x120'), ...avc, ...bare, 'flat.mp4']);
run(['-display_rotation', '90', '-i', 'flat.mp4', '-c', 'copy', ...bare, 'turned.mp4']);
// Seeking without re-encoding starts at the keyframe before, and hides the rest with an edit list.
run(['-ss', '0.5', '-i', 'flat.mp4', '-c', 'copy', ...bare, 'hidden.mp4']);
rmSync(`${dir}flat.mp4`);
run([...tone, ...aac, ...bare, '-f', 'mp4', '-brand', 'isom', 'audio-only.mp4']);

// The first 400 bytes of a real MP4, then a fixed junk pattern.
const junk = Uint8Array.from({ length: 1600 }, (_, i) => (i * 37 + 11) & 0xff);
writeFileSync(`${dir}corrupt.mp4`, Buffer.concat([readFileSync(`${dir}h265.mp4`).subarray(0, 400), junk]));
