/** Puts a file's details and what happens to it into words. */
import { formatMessage } from '../../i18n/format';
import { formatList, formatNumber } from '../../lib/format';
import { codecLabel, formatBitrate } from '../../lib/media-labels';
import { formatTimecode } from '../../lib/timecode';
import type { Messages } from './i18n/en';
import { isLossyCodec, OUTPUT, TARGETS, type Info, type Plan, type Problem, type Target } from './logic';

const hertz = (t: Messages, tag: string, rate: number) => formatMessage(tag, t.hz, { value: formatNumber(rate, tag) });

/** "M4A (AAC)", "Stereo", "44,100 Hz", "3:25", "128 kb/s": the last is the depth ("24-bit") for lossless sound. */
export function factsOf(t: Messages, tag: string, info: Info): string[] {
  const codec = codecLabel(info.codec) ?? t.unknown;
  return [
    codec === info.container ? codec : `${info.container} (${codec})`,
    formatMessage(tag, t.channelCount, { count: info.channels }),
    hertz(t, tag, info.sampleRate),
    formatTimecode(info.duration, tag, info.duration < 10 ? 1 : 0),
    isLossyCodec(info.codec) || !info.codec
      ? formatBitrate(info.bitrate, tag)
      : formatMessage(tag, t.bits, { value: formatNumber(info.bits, tag) }),
  ];
}

/** What happens to a file: "Re-encoded as MP3, 192 kb/s". */
export function outcomeOf(t: Messages, tag: string, run: { info: Info; plan: Plan; target: Target }): string {
  const { info, plan, target } = run;
  const format = OUTPUT[target].name;
  if (plan.action === 'off') return t.errors[plan.problem];
  if (plan.action === 'keep') return formatMessage(tag, t.keep, { format });
  if (plan.action === 'copy') return formatMessage(tag, t.copy, { format });
  const details = [format];
  if (plan.bitrate !== null) details.push(formatBitrate(plan.bitrate, tag));
  if (plan.sampleRate !== info.sampleRate) details.push(hertz(t, tag, plan.sampleRate));
  return formatMessage(tag, t.encode, { details: formatList(details, tag, 'unit') });
}

/** One line for each reason some formats are off: "Opus and AAC (M4A): this browser can’t…". */
export function blockedLines(t: Messages, tag: string, blocked: Partial<Record<Target, Problem>>): string[] {
  const off = TARGETS.filter((x) => blocked[x]);
  return [...new Set(off.map((x) => blocked[x]!))].map((problem) =>
    formatMessage(tag, t.blocked, {
      formats: formatList(
        off.filter((x) => blocked[x] === problem).map((x) => OUTPUT[x].name),
        tag,
        'conjunction',
      ),
      reason: t.errors[problem],
    }),
  );
}
