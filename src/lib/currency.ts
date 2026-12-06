/** Currency helpers built on Intl only (no bundled rate or symbol tables). */
export const NO_CURRENCY = 'none';

/** ISO 4217 codes the browser knows, plus "none" for plain numbers. Same list on server and client. */
export function currencyCodes(): string[] {
  try {
    return [NO_CURRENCY, ...Intl.supportedValuesOf('currency')];
  } catch {
    return [NO_CURRENCY, 'USD', 'EUR', 'GBP', 'INR', 'JPY', 'CNY'];
  }
}

export function currencyName(code: string, tag: string): string {
  try {
    return new Intl.DisplayNames(tag, { type: 'currency' }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** Formats an amount as money in `code`, or as a plain number with two decimals. */
export function formatMoney(value: number, code: string, tag: string): string {
  if (code === NO_CURRENCY) return new Intl.NumberFormat(tag, { maximumFractionDigits: 2, minimumFractionDigits: 2 }).format(value);
  try {
    return new Intl.NumberFormat(tag, { style: 'currency', currency: code }).format(value);
  } catch {
    return `${new Intl.NumberFormat(tag, { maximumFractionDigits: 2 }).format(value)} ${code}`;
  }
}
