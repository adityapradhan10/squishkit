/** How media tools write codecs and bitrates. No media library is needed here, so pages can use it. */
import { formatNumber } from './format';

const CODEC_NAMES: Readonly<Record<string, string>> = {
  avc: 'H.264',
  hevc: 'H.265',
  vp8: 'VP8',
  vp9: 'VP9',
  av1: 'AV1',
  prores: 'ProRes',
  aac: 'AAC',
  mp3: 'MP3',
  opus: 'Opus',
  vorbis: 'Vorbis',
  flac: 'FLAC',
  ac3: 'AC-3',
  eac3: 'E-AC-3',
  dts: 'DTS',
  truehd: 'TrueHD',
  ulaw: 'μ-law',
  alaw: 'A-law',
};

/** A codec as people write it ("aac" → "AAC", "pcm-s16" → "PCM"); null when the file doesn't say which. */
export function codecLabel(codec: string | null): string | null {
  if (!codec) return null;
  return CODEC_NAMES[codec] ?? (codec.startsWith('pcm') ? 'PCM' : codec);
}

/** "128 kb/s" or "4.2 Mb/s", written the way the language writes it. */
export function formatBitrate(kbps: number, tag: string): string {
  const mega = kbps >= 1000;
  return formatNumber(mega ? kbps / 1000 : kbps, tag, {
    style: 'unit',
    unit: mega ? 'megabit-per-second' : 'kilobit-per-second',
    unitDisplay: 'short',
    maximumFractionDigits: mega ? 1 : 0,
  });
}
