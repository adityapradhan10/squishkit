/** Puts the file's details and the plan into words. */
import { formatMessage } from '../../i18n/format';
import { formatBytes, formatList, formatNumber } from '../../lib/format';
import { codecLabel, formatDimensions } from '../../lib/media-labels';
import { formatTimecode } from '../../lib/timecode';
import type { Messages } from './i18n/en';
import { CONTAINER_NAME, type Probe, type Track } from './logic';
import type { Plan, Problem, TrackPlan } from './plan';

type Row = [name: string, value: string];

/** "H.264", or "AAC & AC-3" when there are several tracks. */
function codecsOf(t: Messages, tag: string, tracks: readonly Track[]): string {
  const names = tracks.map((x) => codecLabel(x.codec) ?? t.unknown);
  return names.length ? formatList([...new Set(names)], tag, 'conjunction') : t.none;
}

export function factsOf(t: Messages, tag: string, p: Probe): Row[] {
  return [
    [t.format, CONTAINER_NAME[p.container]],
    [t.size, formatBytes(p.bytes, tag)],
    [t.length, formatTimecode(p.duration, tag, 1)],
    [t.resolution, formatDimensions(p.video, tag)],
    [t.video, codecsOf(t, tag, p.tracks.filter((x) => x.type === 'video'))],
    [t.audio, codecsOf(t, tag, p.tracks.filter((x) => x.type === 'audio'))],
  ];
}

function actionText(t: Messages, tag: string, plan: TrackPlan): string {
  const from = codecLabel(plan.from) ?? t.unknown;
  if (plan.action === 'copy') return formatMessage(tag, t.copied, { codec: from });
  return plan.action === 'drop' ? formatMessage(tag, t.notKept, { codec: from }) : formatMessage(tag, t.encoded, { from, to: codecLabel(plan.codec) ?? '' });
}

/** What happens to each track, and which other parts of the file are lost. */
export function tracksOf(t: Messages, tag: string, { plan, probe }: { plan: Plan; probe: Probe }): Row[] {
  const rows = plan.tracks.map((x): Row => {
    const alike = plan.tracks.filter((y) => y.type === x.type);
    const number = alike.length > 1 ? ` ${formatNumber(alike.indexOf(x) + 1, tag)}` : '';
    return [t[x.type] + number, actionText(t, tag, x)];
  });
  const { subtitles, chapters, data, attachments } = probe.extras;
  // A file that stays an MKV keeps its attachments.
  const lost: [boolean, string][] = [
    [subtitles > 0, t.subtitles],
    [chapters, t.chapters],
    [data, t.data],
    [attachments && plan.container !== probe.container, t.attachments],
  ];
  return [...rows, ...lost.filter(([is]) => is).map(([, name]): Row => [name, t.lost])];
}

export function summaryOf(t: Messages, plan: Plan): string {
  const encoded = plan.tracks.filter((x) => x.action === 'encode').map((x) => x.type);
  if (!encoded.length) return t.summary.copy;
  return encoded.includes('video') ? t.summary.encode : t.summary.sound;
}

/** One line for each reason some of the options can't be picked: "WebM & MOV: this browser can’t…". */
export function blockedLines(t: Messages, tag: string, options: readonly (readonly [name: string, problem: Problem | null])[]): string[] {
  const problems = [...new Set(options.flatMap(([, p]) => p ?? []))];
  return problems.map((p) => formatMessage(tag, t.blocked[p], { name: formatList(options.filter(([, x]) => x === p).map(([name]) => name), tag, 'conjunction') }));
}

/** "MP4 · H.264 · AAC". */
export function resultNote(plan: Plan): string {
  const codecs = plan.tracks.flatMap((x) => (x.action === 'drop' ? [] : codecLabel(x.action === 'encode' ? x.codec : x.from)) ?? []);
  return [CONTAINER_NAME[plan.container], ...new Set(codecs)].join(' · ');
}
