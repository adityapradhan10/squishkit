/** The picked video's details, as the page lists them. */
import { formatBytes } from '../../lib/format';
import { codecLabel, formatBitrate, formatDimensions } from '../../lib/media-labels';
import { formatTimecode } from '../../lib/timecode';
import type { Messages } from './i18n/en';
import { totalBitrate, type Probe } from './logic';

export function factsOf(t: Messages, tag: string, probe: Probe): [name: string, value: string][] {
  return [
    [t.size, formatBytes(probe.bytes, tag)],
    [t.length, formatTimecode(probe.duration, tag, 1)],
    [t.resolution, formatDimensions(probe, tag)],
    [t.video, codecLabel(probe.codec) ?? t.unknown],
    [t.audio, probe.audio ? (codecLabel(probe.audio.codec) ?? t.unknown) : t.none],
    [t.bitrate, formatBitrate(totalBitrate(probe) / 1000, tag)],
  ];
}
