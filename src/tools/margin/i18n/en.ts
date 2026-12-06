import type { Widen } from '../../../i18n/types';

const en = {
  title: 'Margin & markup calculator',
  short: 'Profit margin, markup and selling price from cost',
  description: 'Work out profit margin and markup from cost and price, or the selling price you need for a target margin or markup.',
  keywords: 'margin calculator markup calculator profit margin gross margin selling price from cost pricing business',
  underTheHood: 'Margin is profit divided by price; markup is profit divided by cost. Money is shown with your browser’s currency formats; no exchange rates are used.',
  know: 'I know',
  modes: {
    price: 'Cost and selling price',
    margin: 'Cost and the margin I want',
    markup: 'Cost and the markup I want',
  },
  cost: 'Cost',
  valueLabel: {
    price: 'Selling price',
    margin: 'Margin',
    markup: 'Markup',
  },
  currency: 'Currency',
  noCurrency: 'No currency (plain numbers)',
  price: 'Selling price',
  profit: 'Profit',
  margin: 'Margin',
  markup: 'Markup',
  note: 'A 25% margin is a 33.3% markup: the same profit, measured against the price or against the cost.',
  errors: {
    zeroPrice: 'The selling price is zero, so margin can’t be worked out.',
    marginTooHigh: 'A margin must be below 100%: the profit can’t be the whole price.',
  },
} as const;

export type Messages = Widen<typeof en>;
export default en;
