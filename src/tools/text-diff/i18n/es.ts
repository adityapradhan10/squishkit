import type { Messages } from './en';

/** Machine-translated. */
export default {
  title: 'Comparar textos (diff)',
  short: 'Mira qué cambió entre dos textos',
  description: 'Pega dos versiones de un texto para ver cada línea, palabra o carácter añadido, eliminado o cambiado. Descarga el resultado como parche.',
  keywords: 'diff comparar texto diferencias cambios comprobar parche',
  underTheHood:
    'Las diferencias se calculan con jsdiff usando el algoritmo de Myers. Las líneas cambiadas se comparan palabra por palabra para resaltar exactamente qué cambió. Un límite de tiempo detiene las comparaciones muy grandes antes de que la pestaña se bloquee.',
  original: 'Original',
  changed: 'Modificado',
  placeholderA: 'Pega el texto original o suelta un archivo.',
  placeholderB: 'Pega el texto modificado o suelta un segundo archivo.',
  exampleA: 'Notas de la reunión\nLanzamos el viernes.\nPresupuesto: 1200\nResponsable: Sam\n',
  exampleB: 'Notas de la reunión\nLanzamos el lunes.\nPresupuesto: 1200\nResponsable: Sam y Priya\nPróxima revisión en dos semanas.\n',
  differences: 'Diferencias',
  compareBy: 'Comparar por',
  lines: 'Líneas',
  words: 'Palabras',
  chars: 'Caracteres',
  ignoreWhitespace: 'Ignorar espacios al principio y al final de las líneas',
  ignoreCase: 'Ignorar mayúsculas y minúsculas',
  empty: 'Añade los dos textos para compararlos.',
  identical: 'Los textos son idénticos.',
  unitLines: '{sign}{count, plural, one {# línea} other {# líneas}}',
  unitWords: '{sign}{count, plural, one {# palabra} other {# palabras}}',
  unitChars: '{sign}{count, plural, one {# carácter} other {# caracteres}}',
  folded: '{count, plural, one {# línea sin cambios} other {# líneas sin cambios}}',
  downloadPatch: 'Descargar parche',
  srAdded: 'Añadido: ',
  srRemoved: 'Eliminado: ',
  tooBig: 'Estos textos son demasiado distintos para compararlos rápido. Prueba a comparar por líneas o por partes más pequeñas.',
} as const satisfies Messages;
