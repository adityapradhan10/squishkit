import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Calculadora de porcentajes',
  short: 'X% de Y, qué porcentaje, variación porcentual, sumar o restar un porcentaje',
  description: 'Calcula el porcentaje de un número, qué porcentaje es un número de otro, la variación porcentual entre dos números, o un número más o menos un porcentaje.',
  keywords: 'calculadora de porcentajes porcentaje de un número qué porcentaje variación porcentual aumento disminución descuento',
  underTheHood: 'Aritmética simple, redondeada a 12 cifras significativas para que nunca veas 0,30000000000000004. El enlace guarda tus números, así que puedes compartir un cálculo.',
  question: 'Pregunta',
  modes: {
    of: '¿Cuánto es el X% de Y?',
    whatPercent: '¿Qué porcentaje de Y es X?',
    change: 'Variación porcentual de X a Y',
    apply: 'Y más o menos X%',
  },
  labels: {
    of: { a: 'Porcentaje (X)', b: 'Del número (Y)' },
    whatPercent: { a: 'Parte (X)', b: 'Total (Y)' },
    change: { a: 'De (X)', b: 'A (Y)' },
    apply: { a: 'Porcentaje (X)', b: 'Número (Y)' },
  },
  ofResult: '{a} de {b}',
  whatResult: '{a} como parte de {b}',
  increase: 'Aumento',
  decrease: 'Disminución',
  difference: 'Diferencia',
  plus: '{b} más {a}',
  minus: '{b} menos {a}',
  amount: '{a} de {b}',
  formulaLabel: 'Fórmula',
  formula: {
    of: 'Y × X ÷ 100',
    whatPercent: 'X ÷ Y × 100',
    change: '(Y − X) ÷ |X| × 100',
    apply: 'Y × (1 ± X ÷ 100)',
  },
  note: 'La variación porcentual se mide respecto al valor inicial: pasar de 50 a 100 es +100 %, pero de 100 a 50 es −50 %.',
  divideByZero: 'No se puede dividir entre cero. Cambia el segundo número (o el valor inicial).',
} as const satisfies Messages;
