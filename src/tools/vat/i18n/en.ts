import type { Widen } from '../../../i18n/types';

const en = {
  title: 'VAT, GST & sales tax calculator',
  short: 'Add tax to a price or take it out, at the rate you enter',
  description: 'Add VAT, GST or sales tax to a net price, or work out the tax included in a gross price, at any rate you enter.',
  keywords: 'vat calculator gst calculator sales tax add vat remove vat reverse vat inclusive exclusive tax net gross',
  underTheHood: 'Gross = net × (1 + rate); net = gross ÷ (1 + rate). Amounts are rounded to cents, halves away from zero, unless you turn it off.',
  direction: 'I have',
  add: 'A price before tax (add tax)',
  remove: 'A price including tax (remove tax)',
  net: 'Price before tax',
  gross: 'Price including tax',
  tax: 'Tax',
  rate: 'Tax rate',
  rateHint: 'Rates change and depend on the product; check your tax authority.',
  currency: 'Currency',
  noCurrency: 'No currency (plain numbers)',
  round: 'Round to cents',
  note: 'No tax rates are built in. They change, and differ by country, region and product, so you always type the rate.',
  badRate: 'The rate must be above −100%.',
} as const;

export type Messages = Widen<typeof en>;
export default en;
