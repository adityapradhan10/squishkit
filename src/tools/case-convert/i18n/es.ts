import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Convertidor de mayúsculas y minúsculas',
  short: 'MAYÚSCULAS, minúsculas, Título, Oración, camelCase, snake_case y más',
  description: 'Pasa un texto a mayúsculas, minúsculas, tipo título o tipo oración, o convierte nombres a camelCase, PascalCase, snake_case, kebab-case y otros estilos de código.',
  keywords: 'mayúsculas minúsculas convertir texto tipo título tipo oración capitalizar camelcase snake case kebab case',
  underTheHood:
    'Las letras se cambian con las reglas Unicode de tu navegador, así que las letras con tilde funcionan (ß pasa a SS). Las escrituras sin mayúsculas, como el hindi, el árabe y el chino, se dejan igual.',
  input: 'Texto',
  placeholder: 'Escribe o pega texto, o suelta un archivo .txt.',
  example: 'el veloz murciélago hindú comía feliz cardillo y kiwi. ¡era una herramienta PDF, al fin y al cabo!\nuserAccountId\nXMLHttpRequest',
  style: 'Estilo',
  styles: {
    upper: 'MAYÚSCULAS',
    lower: 'minúsculas',
    title: 'Tipo Título',
    sentence: 'Tipo oración',
    swap: 'iNVERTIR mAYÚSCULAS',
  },
  proseHint: 'Se mantienen los saltos de línea, los espacios y la puntuación.',
  codeHint: 'Cada línea se convierte en un nombre. Se quitan los espacios y la puntuación.',
  empty: 'El texto convertido aparece aquí.',
} as const satisfies Messages;
