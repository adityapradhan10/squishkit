/**
 * Regenerates the fixtures: `pnpm tsx src/tools/audio-convert/fixtures/make.ts`. Needs ffmpeg, a
 * system tool rather than a dependency: on PATH, or named by the FFMPEG variable. Made with ffmpeg 6.1.
 *
 * Tones (440 Hz on the one side, 660 Hz on the other), one second unless noted.
 *
 *   tagged.m4a    AAC, stereo, 44.1 kHz, with a title, artist, album and cover
 *   voice.m4a     AAC, mono, 16 kHz, in a file that calls itself MP4, as voice recorders do
 *   tagged.mp3    320 kb/s, stereo, 44.1 kHz, ID3 tag with the same tags
 *   plain.mp3     64 kb/s, mono, 22.05 kHz, no tag at all
 *   song.flac     16-bit, stereo, 44.1 kHz, a quarter second
 *   hires.flac    24-bit, stereo, 96 kHz, a tenth of a second
 *   sound.wav     16-bit, mono, 32 kHz, half a second
 *   surround.wav  16-bit, 5.1, 48 kHz, a twentieth of a second
 *   voice.opus    Opus, mono                music.ogg    Vorbis, stereo, 44.1 kHz
 *   raw.aac       ADTS, mono, 44.1 kHz      clip.mp4     H.264 + two AAC tracks
 *   silent.mp4    H.264, no sound           corrupt.mp3  an ID3 header followed by junk
 */
import { execFileSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';

const dir = new URL('./', import.meta.url).pathname;
const ffmpeg = process.env['FFMPEG'] ?? 'ffmpeg';
const ff = (...args: string[]) =>
  execFileSync(ffmpeg, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { cwd: dir, stdio: 'inherit' });
const clean = ['-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact'];
const mono = (rate: number, seconds = 1) => ['-f', 'lavfi', '-i', `sine=frequency=440:sample_rate=${rate}:duration=${seconds}`];
const stereo = (rate: number, seconds = 1) => [
  '-f',
  'lavfi',
  '-i',
  `aevalsrc=0.3*sin(440*2*PI*t)|0.3*sin(660*2*PI*t):s=${rate}:d=${seconds}`,
];
const tags = [
  '-metadata',
  'title=ভোরের গান',
  '-metadata',
  'artist=Ana Ruiz',
  '-metadata',
  'album=Mañana',
  '-disposition:v',
  'attached_pic',
];
const picture = ['-f', 'lavfi', '-i', 'color=c=orange:size=16x16:rate=10:duration=0.5'];
const h264 = ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '45'];

ff('-f', 'lavfi', '-i', 'color=c=orange:size=16x16', '-frames:v', '1', 'cover.png');
const withCover = ['-i', 'cover.png', '-map', '0:a', '-map', '1:v', '-c:v', 'copy', ...clean, ...tags];
ff(...stereo(44_100), ...withCover, '-c:a', 'aac', '-b:a', '64k', '-f', 'ipod', 'tagged.m4a');
ff(...stereo(44_100), ...withCover, '-c:a', 'libmp3lame', '-b:a', '320k', '-write_xing', '0', 'tagged.mp3');
rmSync(`${dir}cover.png`);
ff(...mono(16_000), ...clean, '-c:a', 'aac', '-b:a', '16k', '-f', 'mp4', '-brand', 'mp42', 'voice.m4a');
ff(...mono(22_050), ...clean, '-c:a', 'libmp3lame', '-b:a', '64k', '-write_xing', '0', '-id3v2_version', '0', 'plain.mp3');
ff(...stereo(44_100, 0.25), ...clean, '-c:a', 'flac', '-sample_fmt', 's16', 'song.flac');
ff(...stereo(96_000, 0.1), ...clean, '-c:a', 'flac', '-sample_fmt', 's32', '-bits_per_raw_sample', '24', 'hires.flac');
ff(...mono(32_000, 0.5), ...clean, '-c:a', 'pcm_s16le', 'sound.wav');
ff(...mono(48_000, 0.05), ...clean, '-af', 'pan=5.1|FL=c0|FR=c0|FC=c0|LFE=c0|BL=c0|BR=c0', '-c:a', 'pcm_s16le', 'surround.wav');
ff(...mono(48_000), ...clean, '-c:a', 'libopus', '-b:a', '12k', 'voice.opus');
ff(...stereo(44_100), ...clean, '-c:a', 'libvorbis', '-b:a', '64k', 'music.ogg');
ff(...mono(44_100), ...clean, '-c:a', 'aac', '-b:a', '32k', 'raw.aac');
ff(
  ...picture,
  ...mono(44_100, 0.5),
  ...mono(48_000, 0.5),
  '-map',
  '0',
  '-map',
  '1',
  '-map',
  '2',
  ...clean,
  ...h264,
  '-c:a',
  'aac',
  '-b:a',
  '32k',
  'clip.mp4',
);
ff(...picture, ...clean, ...h264, 'silent.mp4');

const junk = Uint8Array.from({ length: 2000 }, (_, i) => (i * 37 + 11) & 0x7f);
writeFileSync(`${dir}corrupt.mp3`, Buffer.concat([Buffer.from('ID3\x04\0\0\0\0\0\0', 'latin1'), junk]));
