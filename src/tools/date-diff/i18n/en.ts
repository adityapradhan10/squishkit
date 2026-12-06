import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Date calculator',
  short: 'Days between two dates, or add and subtract days, weeks, months and years',
  description: 'Count the years, months, days, weeks and business days between two dates, or find the date that is a number of days, weeks, months or years before or after another.',
  keywords: 'date calculator days between dates date difference how many days until add days to date subtract months business days working days age in days countdown',
  underTheHood: 'Plain calendar arithmetic in your browser, on dates without times, so daylight saving changes never shift a day. Months are added like a calendar: 31 January plus one month is the last day of February. Business days are Monday to Friday; public holidays are not counted because they differ by country. The link keeps your dates, so you can share a calculation.',
  question: 'Question',
  modes: { diff: 'Time between two dates', add: 'Add to or subtract from a date' },
  from: 'Start date',
  to: 'End date',
  date: 'Date',
  today: 'Today',
  includeEnd: 'Include the end date (count both days)',
  operation: 'Operation',
  add: 'Add',
  subtract: 'Subtract',
  amount: 'Amount',
  unit: 'Unit',
  units: { days: 'Days', weeks: 'Weeks', months: 'Months', years: 'Years' },
  between: 'Time between',
  betweenBackwards: 'Time between (the end is before the start)',
  totalDays: 'Total days',
  inWeeks: 'In weeks',
  businessDays: 'Business days (Monday–Friday)',
  startDay: 'Start date falls on',
  endDay: 'End date falls on',
  result: 'Result',
  iso: 'ISO 8601',
  daysAway: 'Days from the start date',
  waiting: 'Reading today’s date',
  outOfRange: 'That date is outside the years 1 to 9999. Use a smaller amount.',
  note: 'An empty date means today, so a link without dates always counts from the day it is opened. Public holidays are not taken off business days.',
} as const;

export type Messages = Widen<typeof en>;
export default en;
