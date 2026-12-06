import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Cron expression explainer',
  short: 'Read a cron schedule in plain words and see its next run times in any time zone',
  description: 'Paste a cron expression to see what it means in plain words, check each field, and list its next ten run times in your time zone or any other.',
  keywords: 'cron expression explainer crontab generator cron schedule parser next run times crontab guru cron syntax every 5 minutes',
  underTheHood: 'Each field is checked here first, so a mistake is named precisely. Run times come from croner (MIT) and the sentence from cronstrue (MIT), both running in your browser. Day of month and day of week combine with OR, as in Vixie cron on most Linux systems; other schedulers (Quartz, AWS, Kubernetes) differ in small ways.',
  expression: 'Cron expression',
  expressionHint: 'Five fields: minute, hour, day of month, month, day of week. Add a sixth at the start for seconds. @daily, @hourly and the like work too.',
  presetsLabel: 'Examples',
  presets: {
    everyMinute: 'Every minute',
    every5: 'Every 5 minutes',
    hourly: 'Every hour',
    daily: 'Every day at midnight',
    weekdays9: 'Weekdays at 9:00',
    weekly: 'Mondays at 9:00',
    monthly: 'First of the month',
    yearly: 'Every 1 January',
  },
  zone: 'Time zone',
  meaning: 'What it means',
  fields: { second: 'Second', minute: 'Minute', hour: 'Hour', dayOfMonth: 'Day of month', month: 'Month', dayOfWeek: 'Day of week' },
  allowed: {
    second: '0–59',
    minute: '0–59',
    hour: '0–23',
    dayOfMonth: '1–31, L (last day), 15W (nearest weekday)',
    month: '1–12 or JAN–DEC',
    dayOfWeek: '0–7 or SUN–SAT (0 and 7 are Sunday), 5L (last Friday), 1#2 (second Monday)',
  },
  nextRuns: 'Next runs ({zone})',
  never: 'This schedule never runs (for example, 30 February).',
  noDescription: 'This expression is valid, but it can’t be put into words. The run times below are still correct.',
  englishOnly: 'The sentence above is in English: the library that writes it doesn’t have Hindi yet.',
  fixFirst: 'Fix the expression to see what it means.',
  note: 'Times are worked out in the time zone you pick. A cron job runs in its server’s zone, so pick that one to see when it will really run.',
  errors: {
    empty: 'Type a cron expression, or pick an example.',
    reboot: '@reboot runs once when the machine starts, so it has no schedule to show.',
    count: 'A cron expression has 5 fields (or 6 with seconds); this one has {count, plural, one {# field} other {# fields}}.',
    field: '{field} “{value}” isn’t valid. Allowed: {allowed}.',
  },
} as const;

export type Messages = Widen<typeof en>;
export default en;
