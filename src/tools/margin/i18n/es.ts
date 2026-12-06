import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Calculadora de margen y markup',
  short: 'Margen de beneficio, markup y precio de venta a partir del coste',
  description: 'Calcula el margen de beneficio y el markup a partir del coste y el precio, o el precio de venta necesario para un margen o markup objetivo.',
  keywords: 'calculadora de margen markup margen de beneficio margen bruto precio de venta desde el coste precios negocio',
  underTheHood: 'El margen es el beneficio dividido entre el precio; el markup es el beneficio dividido entre el coste. Los importes se muestran con los formatos de moneda de tu navegador; no se usan tipos de cambio.',
  know: 'Conozco',
  modes: {
    price: 'El coste y el precio de venta',
    margin: 'El coste y el margen que quiero',
    markup: 'El coste y el markup que quiero',
  },
  cost: 'Coste',
  valueLabel: {
    price: 'Precio de venta',
    margin: 'Margen',
    markup: 'Markup',
  },
  currency: 'Moneda',
  noCurrency: 'Sin moneda (números simples)',
  price: 'Precio de venta',
  profit: 'Beneficio',
  margin: 'Margen',
  markup: 'Markup',
  note: 'Un margen del 25 % equivale a un markup del 33,3 %: el mismo beneficio, medido respecto al precio o respecto al coste.',
  errors: {
    zeroPrice: 'El precio de venta es cero, así que no se puede calcular el margen.',
    marginTooHigh: 'El margen debe ser menor que el 100 %: el beneficio no puede ser todo el precio.',
  },
} as const satisfies Messages;
