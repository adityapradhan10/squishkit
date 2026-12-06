import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Calculadora de IVA e impuestos sobre ventas',
  short: 'Suma o quita el impuesto de un precio, al tipo que indiques',
  description: 'Suma el IVA, el GST o el impuesto sobre ventas a un precio neto, o calcula el impuesto incluido en un precio bruto, al tipo que indiques.',
  keywords: 'calculadora de iva sumar iva quitar iva iva incluido precio sin iva impuesto sobre ventas neto bruto',
  underTheHood: 'Bruto = neto × (1 + tipo); neto = bruto ÷ (1 + tipo). Los importes se redondean a céntimos (las mitades, alejándose de cero), salvo que lo desactives.',
  direction: 'Tengo',
  add: 'Un precio sin impuesto (sumar impuesto)',
  remove: 'Un precio con impuesto (quitar impuesto)',
  net: 'Precio sin impuesto',
  gross: 'Precio con impuesto',
  tax: 'Impuesto',
  rate: 'Tipo impositivo',
  rateHint: 'Los tipos cambian y dependen del producto; consulta a tu administración tributaria.',
  currency: 'Moneda',
  noCurrency: 'Sin moneda (números simples)',
  round: 'Redondear a céntimos',
  note: 'No hay tipos incluidos: cambian y varían según el país, la región y el producto, así que siempre escribes tú el tipo.',
  badRate: 'El tipo debe ser mayor que −100 %.',
} as const satisfies Messages;
